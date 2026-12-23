using Shop.Application.Carts;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Application.DiscountCodes;
using Shop.Application.Leads;
using Shop.Application.Notifications;
using Shop.Application.Payments;
using Shop.Application.Products;
using Shop.Application.Stores;
using Shop.Domain.Common;
using Shop.Domain.DiscountCodes;
using Shop.Domain.Leads;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

/// <summary>Places customer orders, creates orders from leads and looks up customer-safe tracking information.</summary>
public class OrderService(
    IOrderRepository orders,
    ICustomerAccountService customers,
    IDiscountCodeRepository codes,
    ILeadRepository leads,
    ICatalogRepository catalog,
    IStoreSettingsRepository storeSettings,
    INotificationScheduler notifications,
    INotificationLogger notificationLogger,
    IVnPayGateway vnPay,
    TimeProvider timeProvider)
{
    private const int MaxCustomerNameLength = 100;

    private const int MaxProvinceLength = 100;

    private const int MaxAddressLength = 400;

    private const int MaxCodeAttempts = 3;

    /// <summary>More than any customer of this shop places; the history page shows them all on one page.</summary>
    private const int MaxCustomerOrders = 200;

    /// <param name="customerId">The signed-in customer's account, which keeps the order in its history. Null for guests.</param>
    public async Task<PlaceOrderResult> PlaceAsync(
        PlaceOrderRequest request, int? customerId, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (request.RequestId != Guid.Empty
            && await orders.FindByRequestIdAsync(request.RequestId, cancellationToken) is { } existing)
        {
            return new(await ToTrackingDtoAsync(existing, cancellationToken), Created: false);
        }

        var validated = ValidateCustomerOrder(request, vnPay.IsEnabled);
        var currency = CountryCode.CurrencyFor(validated.CountryCode);
        var productIds = request.Items.Select(item => item.ProductId).ToArray();
        var normalized = DiscountCode.Normalize(request.DiscountCode);
        for (var attempt = 0; attempt < MaxCodeAttempts; attempt++)
        {
            var level = customerId is { } id ? await customers.GetResellerLevelAsync(id) : null;
            var productsById = await catalog.GetCardsWithStockAsync(productIds, validated.Language, level, cancellationToken);
            var code = normalized.Length == 0 ? null : await codes.FindByCodeAsync(normalized, cancellationToken);
            var now = timeProvider.GetUtcNow();
            var cart = CartCalculator.Calculate(currency, request.Items, productsById, normalized, code, now, level);
            if (cart.DiscountCodeError != null)
            {
                throw new OrderRejectedException(OrderRejectionReason.DiscountCode, cart);
            }

            if (!cart.CanCheckOut)
            {
                throw new OrderRejectedException(OrderRejectionReason.ItemsUnavailable, cart);
            }

            if (request.ExpectedTotal != cart.Total)
            {
                throw new OrderRejectedException(OrderRejectionReason.PriceChanged, cart);
            }

            var lines = BuildSnapshotsFromCart(cart, productsById);
            var order = CreateOrder(
                request.RequestId,
                validated,
                currency,
                lines,
                leadId: null,
                customerId,
                consentAt: now,
                createdAt: now,
                createdByUserId: null);
            order.DiscountCodeId = code?.Id;
            order.DiscountCode = code?.Code;
            code?.Use();
            if (await orders.TryAddAsync(order, cancellationToken))
            {
                QueueOrderPlaced(order.Id);
                return new(await ToTrackingDtoAsync(order, cancellationToken), Created: true);
            }

            if (await orders.FindByRequestIdAsync(request.RequestId, cancellationToken) is { } concurrent)
            {
                return new(await ToTrackingDtoAsync(concurrent, cancellationToken), Created: false);
            }
        }

        throw new DuplicateValueException("Could not generate a unique order code.");
    }

    /// <returns>Null when the lead does not exist.</returns>
    public async Task<CreateOrderFromLeadResult?> CreateFromLeadAsync(
        int leadId, CreateOrderFromLeadRequest request, int userId, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (request.RequestId != Guid.Empty
            && await orders.FindByRequestIdAsync(request.RequestId, cancellationToken) is { } existing
            && existing.LeadId == leadId)
        {
            return new(new CreatedOrderDto(existing.Id, existing.Code), Created: false);
        }

        if (request.Version is null || request.Version.Length == 0)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["version"] = ["The version is required."],
            });
        }

        var lead = await leads.FindForUpdateAsync(leadId, cancellationToken);
        if (lead is null)
        {
            return null;
        }

        if (!lead.Version.SequenceEqual(request.Version))
        {
            throw new OutdatedVersionException("The lead was changed after it was opened.");
        }

        if (await orders.HasActiveOrderForLeadAsync(leadId, cancellationToken))
        {
            throw new LeadAlreadyConvertedException();
        }

        var (validated, errors) = ValidateLeadOrderFields(request, lead.Language, vnPay.IsEnabled);
        var currency = CountryCode.CurrencyFor(validated.CountryCode);
        List<OrderItemSnapshot> lines = [];

        if (request.Items is { Length: > 0 and <= CartService.MaxItems }
            && !request.Items.Any(item => item is null))
        {
            var productIds = request.Items.Select(item => item.ProductId).Distinct().ToArray();
            var productsById = await catalog.GetCardsWithStockAsync(productIds, lead.Language, null, cancellationToken);

            for (var index = 0; index < request.Items.Length; index++)
            {
                var item = request.Items[index];
                if (!productsById.TryGetValue(item.ProductId, out var entry))
                {
                    errors[$"items[{index}].productId"] = ["The selected product is not available."];
                    continue;
                }

                var card = entry.Card;
                if (card.IsQuoteOnly)
                {
                    if (item.UnitPrice is not { } agreedPrice || !Money.IsValidPrice(currency, agreedPrice))
                    {
                        errors[$"items[{index}].unitPrice"] =
                            ["Enter a valid unit price above zero (whole numbers for VND, up to two decimals for USD)."];
                        continue;
                    }

                    lines.Add(new(item.ProductId, card.Sku, card.Name, item.Quantity, entry.WarrantyMonths,
                        agreedPrice, 0, agreedPrice));
                }
                else
                {
                    if (item.UnitPrice is not null)
                    {
                        errors[$"items[{index}].unitPrice"] =
                            ["Unit price cannot be specified for a fixed-price product."];
                        continue;
                    }

                    if (CartCalculator.PriceFixedProduct(currency, entry, item.Quantity, null)
                        is not var (originalUnitPrice, unitPrice, discountPercent, tierMinQuantity, _))
                    {
                        errors[$"items[{index}].productId"] = ["The selected product is not available."];
                        continue;
                    }

                    lines.Add(new(
                        item.ProductId,
                        card.Sku,
                        card.Name,
                        item.Quantity,
                        entry.WarrantyMonths,
                        originalUnitPrice,
                        discountPercent,
                        unitPrice, TierMinQuantity: tierMinQuantity));
                }
            }
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var now = timeProvider.GetUtcNow();
        for (var attempt = 0; attempt < MaxCodeAttempts; attempt++)
        {
            var order = CreateOrder(
                request.RequestId,
                validated,
                currency,
                lines,
                leadId: lead.Id,
                customerId: null,
                consentAt: lead.ConsentAt,
                createdAt: now,
                createdByUserId: userId);
            lead.Status = LeadStatus.Converted;

            if (await orders.TryAddFromLeadAsync(order, lead, request.Version, cancellationToken))
            {
                QueueOrderPlaced(order.Id);
                return new(new CreatedOrderDto(order.Id, order.Code), Created: true);
            }

            if (await orders.FindByRequestIdAsync(request.RequestId, cancellationToken) is { } concurrent
                && concurrent.LeadId == leadId)
            {
                return new(new CreatedOrderDto(concurrent.Id, concurrent.Code), Created: false);
            }
        }

        throw new DuplicateValueException("Could not generate a unique order code.");
    }

    public async Task<OrderTrackingDto?> LookUpAsync(
        LookUpOrderRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        var code = OrderCode.Normalize(request.Code);
        var phone = PhoneNumber.Normalize(request.Phone);
        if (code.Length == 0 || phone is null)
        {
            return null;
        }

        var order = await orders.FindByCodeAndPhoneAsync(code, phone, cancellationToken);
        return order is null ? null : await ToTrackingDtoAsync(order, cancellationToken);
    }

    public Task<IReadOnlyList<CustomerOrderSummaryDto>> ListCustomerOrdersAsync(
        int customerId, CancellationToken cancellationToken) =>
        orders.ListForCustomerAsync(customerId, MaxCustomerOrders, cancellationToken);

    /// <returns>Null when the order does not exist or belongs to someone else.</returns>
    public async Task<OrderTrackingDto?> GetCustomerOrderAsync(
        int customerId, string code, CancellationToken cancellationToken)
    {
        var normalized = OrderCode.Normalize(code);
        if (normalized.Length == 0)
        {
            return null;
        }

        var order = await orders.FindByCodeForCustomerAsync(normalized, customerId, cancellationToken);
        return order is null ? null : await ToTrackingDtoAsync(order, cancellationToken);
    }

    private void QueueOrderPlaced(int orderId)
    {
        try
        {
            notifications.OrderPlaced(orderId);
        }
        catch (Exception exception)
        {
            notificationLogger.QueueFailed("OrderPlaced", orderId, exception);
        }
    }

    private static ValidatedOrder ValidateCustomerOrder(PlaceOrderRequest request, bool vnPayEnabled)
    {
        Dictionary<string, string[]> errors = [];

        if (request.Language is not { } language || !Enum.IsDefined(language))
        {
            errors["language"] = ["A valid language is required."];
            language = Language.Vi;
        }

        var countryCode = CountryCode.Normalize(request.CountryCode);
        if (!string.Equals(countryCode, CountryCode.Vietnam, StringComparison.Ordinal))
        {
            errors["countryCode"] = ["quoteRequired"];
            countryCode = CountryCode.Vietnam;
        }

        var validated = ValidateCommonFields(
            request.RequestId,
            language,
            request.CustomerName,
            request.Phone,
            request.Email,
            countryCode!,
            request.Province,
            request.Address,
            request.Note,
            request.PaymentMethod,
            vnPayEnabled,
            errors);

        if (!request.HasConsented)
        {
            errors["hasConsented"] = ["Consent is required to place an order."];
        }

        ValidateCustomerItems(request.Items, errors);

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        return validated;
    }

    private static (ValidatedOrder Validated, Dictionary<string, string[]> Errors) ValidateLeadOrderFields(
        CreateOrderFromLeadRequest request, Language language, bool vnPayEnabled)
    {
        Dictionary<string, string[]> errors = [];

        var countryCode = CountryCode.Normalize(request.CountryCode);
        if (countryCode is null)
        {
            errors["countryCode"] = ["Enter a two-letter country code."];
            countryCode = CountryCode.Vietnam;
        }

        var validated = ValidateCommonFields(
            request.RequestId,
            language,
            request.CustomerName,
            request.Phone,
            request.Email,
            countryCode,
            request.Province,
            request.Address,
            request.Note,
            request.PaymentMethod,
            vnPayEnabled,
            errors);

        ValidateLeadItems(request.Items, errors);
        return (validated, errors);
    }

    private static ValidatedOrder ValidateCommonFields(
        Guid requestId,
        Language language,
        string? rawCustomerName,
        string? rawPhone,
        string? rawEmail,
        string countryCode,
        string? rawProvince,
        string? rawAddress,
        string? rawNote,
        PaymentMethod? rawPaymentMethod,
        bool vnPayEnabled,
        Dictionary<string, string[]> errors)
    {
        if (requestId == Guid.Empty)
        {
            errors["requestId"] = ["A request id is required."];
        }

        var customerName = TrimToNull(rawCustomerName);
        if (customerName is null)
        {
            errors["customerName"] = ["Customer name is required."];
        }
        else if (customerName.Length > MaxCustomerNameLength)
        {
            errors["customerName"] = [$"Customer name must be at most {MaxCustomerNameLength} characters."];
        }

        var phone = PhoneNumber.Normalize(rawPhone);
        if (phone is null)
        {
            errors["phone"] = ["Enter a valid phone number."];
        }

        var email = TrimToNull(rawEmail);
        if (email is not null && !EmailValidation.IsValid(email))
        {
            errors["email"] = ["Enter a valid email address."];
        }

        var province = TrimToNull(rawProvince);
        if (province is null)
        {
            errors["province"] = ["Province is required."];
        }
        else if (province.Length > MaxProvinceLength)
        {
            errors["province"] = [$"Province must be at most {MaxProvinceLength} characters."];
        }

        var address = TrimToNull(rawAddress);
        if (address is null)
        {
            errors["address"] = ["Address is required."];
        }
        else if (address.Length > MaxAddressLength)
        {
            errors["address"] = [$"Address must be at most {MaxAddressLength} characters."];
        }

        var note = TrimToNull(rawNote);
        if (note is not null && note.Length > Order.MaxNoteLength)
        {
            errors["note"] = [$"Note must be at most {Order.MaxNoteLength} characters."];
        }

        if (rawPaymentMethod is not { } paymentMethod || !Enum.IsDefined(paymentMethod))
        {
            errors["paymentMethod"] = ["A valid payment method is required."];
            paymentMethod = PaymentMethod.CashOnDelivery;
        }
        else if (paymentMethod == PaymentMethod.VnPay
            && (!vnPayEnabled || !string.Equals(countryCode, CountryCode.Vietnam, StringComparison.Ordinal)))
        {
            // VNPay takes only VND, and the currency follows the delivery country.
            errors["paymentMethod"] = ["unavailable"];
        }

        return new(
            language,
            customerName ?? string.Empty,
            phone ?? string.Empty,
            email,
            countryCode,
            province ?? string.Empty,
            address ?? string.Empty,
            note,
            paymentMethod);
    }

    private static void ValidateCustomerItems(CartItemRequest[]? items, Dictionary<string, string[]> errors)
    {
        if (items is null || items.Length == 0)
        {
            errors["items"] = ["At least one item is required."];
            return;
        }

        if (items.Length > CartService.MaxItems)
        {
            errors["items"] = [$"An order may contain at most {CartService.MaxItems} items."];
            return;
        }

        if (items.Any(item => item is null))
        {
            errors["items"] = ["Each order item must be an object."];
            return;
        }

        HashSet<int> seenIds = [];
        for (var index = 0; index < items.Length; index++)
        {
            var item = items[index];
            if (item.Quantity is < 1 or > CartService.MaxQuantity)
            {
                errors[$"items[{index}].quantity"] = [$"Quantity must be between 1 and {CartService.MaxQuantity}."];
            }

            if (!seenIds.Add(item.ProductId))
            {
                errors["items"] = ["Each product may appear only once in an order."];
            }
        }
    }

    private static void ValidateLeadItems(
        CreateOrderFromLeadItemRequest[]? items, Dictionary<string, string[]> errors)
    {
        if (items is null || items.Length == 0)
        {
            errors["items"] = ["At least one item is required."];
            return;
        }

        if (items.Length > CartService.MaxItems)
        {
            errors["items"] = [$"An order may contain at most {CartService.MaxItems} items."];
            return;
        }

        if (items.Any(item => item is null))
        {
            errors["items"] = ["Each order item must be an object."];
            return;
        }

        for (var index = 0; index < items.Length; index++)
        {
            var item = items[index];
            if (item.Quantity is < 1 or > LeadService.MaxQuantity)
            {
                errors[$"items[{index}].quantity"] =
                    [$"Quantity must be between 1 and {LeadService.MaxQuantity}."];
            }
        }
    }

    private static List<OrderItemSnapshot> BuildSnapshotsFromCart(
        CartSummaryDto cart, IReadOnlyDictionary<int, ProductCardWithStockDto> productsById)
    {
        List<OrderItemSnapshot> lines = new(cart.Items.Count);
        foreach (var line in cart.Items)
        {
            var product = line.Product!;
            var originalUnitPrice = line.OriginalUnitPrice!.Value;
            var unitPrice = line.UnitPrice!.Value;
            var discountPercent = line.TierMinQuantity is null && line.ResellerLevel is null && unitPrice < originalUnitPrice && product.Sale is { } sale
                ? sale.Percent
                : 0;

            lines.Add(new(
                line.ProductId,
                product.Sku,
                product.Name,
                line.Quantity,
                productsById[line.ProductId].WarrantyMonths,
                originalUnitPrice,
                discountPercent,
                unitPrice, line.CodeDiscount ?? 0m, line.TierMinQuantity, line.ResellerLevel));
        }

        return lines;
    }

    private static Order CreateOrder(
        Guid requestId,
        ValidatedOrder validated,
        CurrencyCode currency,
        IReadOnlyList<OrderItemSnapshot> lines,
        int? leadId,
        int? customerId,
        DateTimeOffset consentAt,
        DateTimeOffset createdAt,
        int? createdByUserId)
    {
        var order = new Order
        {
            RequestId = requestId,
            Code = OrderCode.Create(createdAt),
            Language = validated.Language,
            CustomerName = validated.CustomerName,
            Phone = validated.Phone,
            Email = validated.Email,
            CountryCode = validated.CountryCode,
            Province = validated.Province,
            Address = validated.Address,
            Note = validated.Note,
            CurrencyCode = currency,
            PaymentMethod = validated.PaymentMethod,
            LeadId = leadId,
            UserId = customerId,
            ConsentAt = consentAt,
            CreatedAt = createdAt,
        };

        foreach (var line in lines)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = line.ProductId,
                Sku = line.Sku,
                ProductName = line.ProductName,
                Quantity = line.Quantity,
                WarrantyMonths = line.WarrantyMonths,
                OriginalUnitPrice = line.OriginalUnitPrice,
                DiscountPercent = line.DiscountPercent,
                UnitPrice = line.UnitPrice,
                CodeDiscount = line.CodeDiscount,
                TierMinQuantity = line.TierMinQuantity,
                ResellerLevel = line.ResellerLevel,
            });
        }

        order.RecalculateTotal();
        order.Logs.Add(new OrderLog
        {
            Kind = OrderLogKind.Status,
            Status = OrderStatus.New,
            UserId = createdByUserId,
            CreatedAt = createdAt,
        });

        return order;
    }

    private async Task<OrderTrackingDto> ToTrackingDtoAsync(Order order, CancellationToken cancellationToken)
    {
        BankTransferInfoDto? bankTransfer = null;
        if (order.CurrencyCode == CurrencyCode.Vnd
            && order.PaymentMethod == PaymentMethod.BankTransfer
            && order.AmountDue > 0m
            && order.Status != OrderStatus.Cancelled)
        {
            var settings = await storeSettings.FindAsync(cancellationToken);
            if (settings is { HasBankAccount: true })
            {
                var qrPayload = VietQr.Build(
                    settings.BankBin!,
                    settings.BankAccountNumber!,
                    order.AmountDue,
                    order.Code);
                bankTransfer = new(
                    settings.BankName!,
                    settings.BankAccountNumber!,
                    settings.BankAccountName!,
                    order.AmountDue,
                    order.Code,
                    qrPayload);
            }
        }

        List<OrderTrackingItemDto> items =
        [
            .. order.Items
                .OrderBy(item => item.Id)
                .Select(item => new OrderTrackingItemDto(
                    item.ProductId,
                    item.Sku,
                    item.ProductName,
                    item.Quantity,
                    item.OriginalUnitPrice,
                    item.DiscountPercent,
                    item.UnitPrice,
                    item.LineTotal, item.CodeDiscount, item.TierMinQuantity, item.ResellerLevel)),
        ];

        return new(
            order.Code,
            order.Status,
            order.CreatedAt,
            order.Language,
            order.CurrencyCode,
            order.PaymentMethod,
            order.PaymentStatus,
            items,
            order.ItemsTotal,
            order.ShippingFee,
            order.Total,
            order.AmountDue,
            BuildHistory(order.Logs),
            bankTransfer,
            OnlinePaymentRules.CanPay(order, vnPay.IsEnabled), order.DiscountCode, order.DiscountAmount);
    }

    private static List<OrderHistoryEntryDto> BuildHistory(IEnumerable<OrderLog> logs)
    {
        List<OrderHistoryEntryDto> history = [];
        HashSet<OrderStatus> seen = [];
        foreach (var log in logs
            .Where(item => item.Kind == OrderLogKind.Status)
            .OrderBy(item => item.CreatedAt)
            .ThenBy(item => item.Id))
        {
            if (seen.Add(log.Status))
            {
                history.Add(new(log.Status, log.CreatedAt));
            }
        }

        return history;
    }

    private static string? TrimToNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private sealed record ValidatedOrder(
        Language Language,
        string CustomerName,
        string Phone,
        string? Email,
        string CountryCode,
        string Province,
        string Address,
        string? Note,
        PaymentMethod PaymentMethod);

    private sealed record OrderItemSnapshot(
        int ProductId,
        string Sku,
        string ProductName,
        int Quantity,
        int WarrantyMonths,
        decimal OriginalUnitPrice,
        int DiscountPercent,
        decimal UnitPrice, decimal CodeDiscount = 0m, int? TierMinQuantity = null, int? ResellerLevel = null);
}
