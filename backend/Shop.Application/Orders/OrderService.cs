using Shop.Application.Carts;
using Shop.Application.Common;
using Shop.Application.Payments;
using Shop.Application.Products;
using Shop.Application.Stores;
using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

/// <summary>Places customer orders and looks up customer-safe tracking information.</summary>
public class OrderService(
    IOrderRepository orders,
    ICatalogRepository catalog,
    IStoreSettingsRepository storeSettings,
    TimeProvider timeProvider)
{
    private const string VietnamCountryCode = "VN";

    private const int MaxCustomerNameLength = 100;

    private const int MaxProvinceLength = 100;

    private const int MaxAddressLength = 400;

    private const int MaxNoteLength = 1000;

    private const int MaxCodeAttempts = 3;

    public async Task<PlaceOrderResult> PlaceAsync(
        PlaceOrderRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (request.RequestId != Guid.Empty
            && await orders.FindByRequestIdAsync(request.RequestId, cancellationToken) is { } existing)
        {
            return new(await ToTrackingDtoAsync(existing, cancellationToken), Created: false);
        }

        var validated = Validate(request);
        var currency = validated.CountryCode == VietnamCountryCode ? CurrencyCode.Vnd : CurrencyCode.Usd;
        var productIds = request.Items.Select(item => item.ProductId).ToArray();
        var productsById = await catalog.GetCardsWithStockAsync(productIds, validated.Language, cancellationToken);
        var cart = CartCalculator.Calculate(currency, request.Items, productsById);

        if (!cart.CanCheckOut)
        {
            throw new OrderRejectedException(OrderRejectionReason.ItemsUnavailable, cart);
        }

        if (request.ExpectedTotal != cart.Total)
        {
            throw new OrderRejectedException(OrderRejectionReason.PriceChanged, cart);
        }

        var now = timeProvider.GetUtcNow();
        for (var attempt = 0; attempt < MaxCodeAttempts; attempt++)
        {
            var order = CreateOrder(request.RequestId, validated, currency, cart, now);
            if (await orders.TryAddAsync(order, cancellationToken))
            {
                return new(await ToTrackingDtoAsync(order, cancellationToken), Created: true);
            }

            if (await orders.FindByRequestIdAsync(request.RequestId, cancellationToken) is { } concurrent)
            {
                return new(await ToTrackingDtoAsync(concurrent, cancellationToken), Created: false);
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

    private static ValidatedOrder Validate(PlaceOrderRequest request)
    {
        Dictionary<string, string[]> errors = [];

        if (request.RequestId == Guid.Empty)
        {
            errors["requestId"] = ["A request id is required."];
        }

        if (request.Language is not { } language || !Enum.IsDefined(language))
        {
            errors["language"] = ["A valid language is required."];
            language = Language.Vi;
        }

        var customerName = TrimToNull(request.CustomerName);
        if (customerName is null)
        {
            errors["customerName"] = ["Customer name is required."];
        }
        else if (customerName.Length > MaxCustomerNameLength)
        {
            errors["customerName"] = [$"Customer name must be at most {MaxCustomerNameLength} characters."];
        }

        var phone = PhoneNumber.Normalize(request.Phone);
        if (phone is null)
        {
            errors["phone"] = ["Enter a valid phone number."];
        }

        var email = TrimToNull(request.Email);
        if (email is not null && !EmailValidation.IsValid(email))
        {
            errors["email"] = ["Enter a valid email address."];
        }

        var countryCode = TrimToNull(request.CountryCode)?.ToUpperInvariant();
        if (!string.Equals(countryCode, VietnamCountryCode, StringComparison.Ordinal))
        {
            errors["countryCode"] = ["quoteRequired"];
        }

        var province = TrimToNull(request.Province);
        if (province is null)
        {
            errors["province"] = ["Province is required."];
        }
        else if (province.Length > MaxProvinceLength)
        {
            errors["province"] = [$"Province must be at most {MaxProvinceLength} characters."];
        }

        var address = TrimToNull(request.Address);
        if (address is null)
        {
            errors["address"] = ["Address is required."];
        }
        else if (address.Length > MaxAddressLength)
        {
            errors["address"] = [$"Address must be at most {MaxAddressLength} characters."];
        }

        var note = TrimToNull(request.Note);
        if (note is not null && note.Length > MaxNoteLength)
        {
            errors["note"] = [$"Note must be at most {MaxNoteLength} characters."];
        }

        if (request.PaymentMethod is not { } paymentMethod || !Enum.IsDefined(paymentMethod))
        {
            errors["paymentMethod"] = ["A valid payment method is required."];
            paymentMethod = PaymentMethod.CashOnDelivery;
        }

        if (!request.HasConsented)
        {
            errors["hasConsented"] = ["Consent is required to place an order."];
        }

        ValidateItems(request.Items, errors);

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        return new(
            language,
            customerName!,
            phone!,
            email,
            countryCode!,
            province!,
            address!,
            note,
            paymentMethod);
    }

    private static void ValidateItems(CartItemRequest[]? items, Dictionary<string, string[]> errors)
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

    private static Order CreateOrder(
        Guid requestId,
        ValidatedOrder validated,
        CurrencyCode currency,
        CartSummaryDto cart,
        DateTimeOffset now)
    {
        var order = new Order
        {
            RequestId = requestId,
            Code = OrderCode.Create(now),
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
            ConsentAt = now,
            CreatedAt = now,
        };

        foreach (var line in cart.Items)
        {
            var product = line.Product!;
            var originalUnitPrice = line.OriginalUnitPrice!.Value;
            var unitPrice = line.UnitPrice!.Value;
            var discountPercent = unitPrice < originalUnitPrice && product.Sale is { } sale
                ? sale.Percent
                : 0;

            order.Items.Add(new OrderItem
            {
                ProductId = line.ProductId,
                Sku = product.Sku,
                ProductName = product.Name,
                Quantity = line.Quantity,
                OriginalUnitPrice = originalUnitPrice,
                DiscountPercent = discountPercent,
                UnitPrice = unitPrice,
            });
        }

        order.RecalculateTotal();
        order.Logs.Add(new OrderLog
        {
            Status = OrderStatus.New,
            UserId = null,
            CreatedAt = now,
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
                    item.LineTotal)),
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
            bankTransfer);
    }

    private static List<OrderHistoryEntryDto> BuildHistory(IEnumerable<OrderLog> logs)
    {
        List<OrderHistoryEntryDto> history = [];
        HashSet<OrderStatus> seen = [];
        foreach (var log in logs.OrderBy(item => item.CreatedAt).ThenBy(item => item.Id))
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
}
