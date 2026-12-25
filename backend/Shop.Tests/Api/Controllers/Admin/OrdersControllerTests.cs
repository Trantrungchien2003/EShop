using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Carts;
using Shop.Application.Common;
using Shop.Application.Orders;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class OrdersControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _adminOrdersPath = new("/api/admin/orders", UriKind.Relative);

    private static readonly Uri _publicOrdersPath = new("/api/orders", UriKind.Relative);

    private static readonly Uri _lookupPath = new("/api/orders/lookup", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _anonymous = null!;

    private HttpClient _sales = null!;

    private HttpClient _administrator = null!;

    private HttpClient _warehouse = null!;

    private int _categoryId;

    private int _brandId;

    public async Task InitializeAsync()
    {
        _anonymous = api.CreateHttpsClient();
        _sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        _warehouse = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        (_categoryId, _brandId) = await AddCategoryAndBrandAsync();
    }

    public Task DisposeAsync()
    {
        _anonymous.Dispose();
        _sales.Dispose();
        _administrator.Dispose();
        _warehouse.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task ConfirmDeductsStockCancelFromConfirmedRestoresAndCancelFromNewLeavesStockAloneAsync()
    {
        var product = await CreateProductAsync(stock: 10, priceVnd: 1_000_000m);

        // 1. Cancelling a New order never touches stock.
        var newOrder = await PlaceCustomerOrderAsync([new(product.Id, 3)], 3_000_000m);
        var newDetail = await GetDetailAsync(newOrder.Id);
        using (var cancelNew = await _sales.PostAsJsonAsync(
            StatusPath(newOrder.Id),
            new ChangeOrderStatusRequest(OrderStatus.Cancelled, newDetail.Version, null, "Khách đổi ý"),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, cancelNew.StatusCode);
        }

        Assert.Equal(10, await ReadStockAsync(product.Id));

        // 2. Confirming deducts stock, and cancelling from Confirmed restores it.
        var order = await PlaceCustomerOrderAsync([new(product.Id, 4)], 4_000_000m);
        var opened = await GetDetailAsync(order.Id);
        Assert.Equal([OrderStatus.Confirmed, OrderStatus.Cancelled], opened.AllowedStatuses);

        using (var confirm = await _sales.PostAsJsonAsync(
            StatusPath(order.Id),
            new ChangeOrderStatusRequest(OrderStatus.Confirmed, opened.Version, 50_000m, "Đã gọi xác nhận"),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, confirm.StatusCode);
        }

        Assert.Equal(6, await ReadStockAsync(product.Id));
        var confirmed = await GetDetailAsync(order.Id);
        Assert.Equal(OrderStatus.Confirmed, confirmed.Status);
        Assert.Equal(50_000m, confirmed.ShippingFee);
        Assert.Equal(4_050_000m, confirmed.Total);
        Assert.Equal([OrderStatus.Shipping, OrderStatus.Cancelled], confirmed.AllowedStatuses);
        Assert.Equal(6, Assert.Single(confirmed.Items).Stock);

        using (var cancelConfirmed = await _sales.PostAsJsonAsync(
            StatusPath(order.Id),
            new ChangeOrderStatusRequest(OrderStatus.Cancelled, confirmed.Version, null, "Hết hàng vận chuyển"),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, cancelConfirmed.StatusCode);
        }

        Assert.Equal(10, await ReadStockAsync(product.Id));
        var cancelled = await GetDetailAsync(order.Id);
        Assert.Equal(OrderStatus.Cancelled, cancelled.Status);
        Assert.Empty(cancelled.AllowedStatuses);

        var history = await _warehouse.GetFromJsonAsync<JsonElement>(
            new Uri($"/api/admin/stock/{product.Id}/movements", UriKind.Relative));
        Assert.Equal(["inStockSerials", "items", "page", "pageSize", "product", "total"],
            history.EnumerateObject().Select(field => field.Name).Order(StringComparer.Ordinal));
        Assert.Equal(["lowStockLevel", "name", "productId", "sku", "stock", "tracksSerials"],
            history.GetProperty("product").EnumerateObject().Select(field => field.Name).Order(StringComparer.Ordinal));
        Assert.Equal(3, history.GetProperty("total").GetInt32());
        Assert.Empty(history.GetProperty("inStockSerials").EnumerateArray());
        var entries = history.GetProperty("items").EnumerateArray().ToArray();
        Assert.Equal(["orderCancelled", "orderConfirmed", "correction"],
            entries.Select(item => item.GetProperty("kind").GetString()));
        Assert.Equal([4, -4, 10], entries.Select(item => item.GetProperty("quantity").GetInt32()));
        Assert.Equal([10, 6, 10], entries.Select(item => item.GetProperty("stockAfter").GetInt32()));
        Assert.All(entries.Take(2), item =>
        {
            Assert.Equal(order.Code, item.GetProperty("orderCode").GetString());
            Assert.Equal(ApiFixture.EmailFor(RoleNames.Sales), item.GetProperty("userEmail").GetString());
            Assert.Null(item.GetProperty("note").GetString());
            Assert.Null(item.GetProperty("reason").GetString());
            Assert.Empty(item.GetProperty("serialNumbers").EnumerateArray());
            Assert.Equal(["createdAt", "id", "kind", "note", "orderCode", "quantity", "reason", "serialNumbers", "stockAfter", "userEmail"],
                item.EnumerateObject().Select(field => field.Name).Order(StringComparer.Ordinal));
        });
        var json = history.GetRawText();
        Assert.DoesNotContain(opened.CustomerName, json, StringComparison.Ordinal);
        Assert.DoesNotContain(opened.Phone, json, StringComparison.Ordinal);
        Assert.DoesNotContain(opened.Address, json, StringComparison.Ordinal);
    }

    [Fact]
    public async Task NotEnoughStockReturnsConflictAndChangesNothingForAnyLineAsync()
    {
        var enough = await CreateProductAsync(stock: 8, priceVnd: 500_000m);
        var scarce = await CreateProductAsync(stock: 2, priceVnd: 600_000m);
        var order = await PlaceCustomerOrderAsync([new(enough.Id, 3), new(scarce.Id, 2)], 2_700_000m);

        // Reduce stock of the second product before confirmation.
        await SetStockAsync(scarce.Id, 1);

        var opened = await GetDetailAsync(order.Id);
        using var response = await _sales.PostAsJsonAsync(
            StatusPath(order.Id),
            new ChangeOrderStatusRequest(OrderStatus.Confirmed, opened.Version, 30_000m, null),
            _jsonOptions);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("notEnoughStock", doc.RootElement.GetProperty("reason").GetString());
        var items = doc.RootElement.GetProperty("items").Deserialize<InsufficientStockItemDto[]>(_jsonOptions)!;
        var shortage = Assert.Single(items);
        Assert.Equal(scarce.Id, shortage.ProductId);
        Assert.Equal(scarce.Sku, shortage.Sku);
        Assert.Equal(2, shortage.Quantity);
        Assert.Equal(1, shortage.Stock);

        // Neither product lost stock and the order remained New.
        Assert.Equal(8, await ReadStockAsync(enough.Id));
        Assert.Equal(1, await ReadStockAsync(scarce.Id));
        var stillNew = await GetDetailAsync(order.Id);
        Assert.Equal(OrderStatus.New, stillNew.Status);
    }

    [Fact]
    public async Task SameProductInTwoLinesCountsTogetherForStockCheckDeductionAndRestoreAsync()
    {
        var product = await CreateProductAsync(stock: 5, priceVnd: 400_000m);
        var orderId = await InsertOrderWithLinesAsync((product.Id, product.Sku, 3, 400_000m), (product.Id, product.Sku, 3, 350_000m));

        // Total needed is 6 > stock 5 -> 409 with quantity 6.
        var opened = await GetDetailAsync(orderId);
        using (var tooLittle = await _sales.PostAsJsonAsync(
            StatusPath(orderId),
            new ChangeOrderStatusRequest(OrderStatus.Confirmed, opened.Version, 0m, null),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Conflict, tooLittle.StatusCode);
            using var doc = JsonDocument.Parse(await tooLittle.Content.ReadAsStringAsync());
            var shortage = Assert.Single(
                doc.RootElement.GetProperty("items").Deserialize<InsufficientStockItemDto[]>(_jsonOptions)!);
            Assert.Equal((product.Id, 6, 5), (shortage.ProductId, shortage.Quantity, shortage.Stock));
        }

        Assert.Equal(5, await ReadStockAsync(product.Id));

        // Raise stock to 7 -> confirm deducts 6 (leaving 1), cancel restores 6 (back to 7).
        await SetStockAsync(product.Id, 7);
        using (var confirm = await _sales.PostAsJsonAsync(
            StatusPath(orderId),
            new ChangeOrderStatusRequest(OrderStatus.Confirmed, opened.Version, 20_000m, null),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, confirm.StatusCode);
        }

        Assert.Equal(1, await ReadStockAsync(product.Id));

        var confirmed = await GetDetailAsync(orderId);
        using (var cancel = await _sales.PostAsJsonAsync(
            StatusPath(orderId),
            new ChangeOrderStatusRequest(OrderStatus.Cancelled, confirmed.Version, null, "Hủy đơn"),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, cancel.StatusCode);
        }

        Assert.Equal(7, await ReadStockAsync(product.Id));
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var quantities = await context.StockMovements.Where(item => item.OrderId == orderId)
            .OrderBy(item => item.Id).Select(item => item.Quantity).ToArrayAsync();
        Assert.Equal([-3, -3, 3, 3], quantities);
    }

    [Fact]
    public async Task TwoConcurrentConfirmationsForTheLastPiecesGiveOneSuccessOneConflictAndNonNegativeStockAsync()
    {
        var product = await CreateProductAsync(stock: 5, priceVnd: 1_000_000m);
        var firstOrder = await PlaceCustomerOrderAsync([new(product.Id, 3)], 3_000_000m);
        var secondOrder = await PlaceCustomerOrderAsync([new(product.Id, 3)], 3_000_000m);
        var firstDetail = await GetDetailAsync(firstOrder.Id);
        var secondDetail = await GetDetailAsync(secondOrder.Id);

        using var salesOne = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var salesTwo = await api.CreateSignedInClientAsync(RoleNames.Sales);

        var responses = await Task.WhenAll(
            salesOne.PostAsJsonAsync(
                StatusPath(firstOrder.Id),
                new ChangeOrderStatusRequest(OrderStatus.Confirmed, firstDetail.Version, 0m, null),
                _jsonOptions),
            salesTwo.PostAsJsonAsync(
                StatusPath(secondOrder.Id),
                new ChangeOrderStatusRequest(OrderStatus.Confirmed, secondDetail.Version, 0m, null),
                _jsonOptions));

        try
        {
            var statuses = responses.Select(response => response.StatusCode).Order().ToArray();
            Assert.Equal([HttpStatusCode.NoContent, HttpStatusCode.Conflict], statuses);
            Assert.Equal(2, await ReadStockAsync(product.Id));
        }
        finally
        {
            foreach (var response in responses)
            {
                response.Dispose();
            }
        }
    }

    [Fact]
    public async Task OutdatedVersionReturnsPreconditionFailedAcrossStatusFeeAndPaymentEndpointsAsync()
    {
        var product = await CreateProductAsync(stock: 10, priceVnd: 1_000_000m);
        var order = await PlaceCustomerOrderAsync([new(product.Id, 1)], 1_000_000m);
        var opened = await GetDetailAsync(order.Id);

        using (var confirm = await _sales.PostAsJsonAsync(
            StatusPath(order.Id),
            new ChangeOrderStatusRequest(OrderStatus.Confirmed, opened.Version, 25_000m, null),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, confirm.StatusCode);
        }

        using var staleStatus = await _sales.PostAsJsonAsync(
            StatusPath(order.Id),
            new ChangeOrderStatusRequest(OrderStatus.Shipping, opened.Version, null, null),
            _jsonOptions);
        using var staleFee = await _sales.PutAsJsonAsync(
            ShippingFeePath(order.Id),
            new UpdateShippingFeeRequest(40_000m, opened.Version),
            _jsonOptions);
        using var stalePayment = await _sales.PutAsJsonAsync(
            PaymentPath(order.Id),
            new UpdateOrderPaymentRequest(true, opened.Version),
            _jsonOptions);

        Assert.Equal(HttpStatusCode.PreconditionFailed, staleStatus.StatusCode);
        Assert.Equal(HttpStatusCode.PreconditionFailed, staleFee.StatusCode);
        Assert.Equal(HttpStatusCode.PreconditionFailed, stalePayment.StatusCode);
    }

    [Fact]
    public async Task ShippingFeePaymentHistoryAndCustomerTrackingFollowContractRulesAsync()
    {
        var product = await CreateProductAsync(stock: 10, priceVnd: 1_000_000m);
        var order = await PlaceCustomerOrderAsync([new(product.Id, 1)], 1_000_000m, phone: "0912345678");
        var opened = await GetDetailAsync(order.Id);

        // Shipping fee update is rejected while New; confirm requires shippingFee; cancel requires note.
        using (var feeWhileNew = await _sales.PutAsJsonAsync(
            ShippingFeePath(order.Id), new UpdateShippingFeeRequest(30_000m, opened.Version), _jsonOptions))
        {
            Assert.Equal(["shippingFee"], await ReadErrorFieldsAsync(feeWhileNew));
        }

        using (var confirmWithoutFee = await _sales.PostAsJsonAsync(
            StatusPath(order.Id), new ChangeOrderStatusRequest(OrderStatus.Confirmed, opened.Version, null, null), _jsonOptions))
        {
            Assert.Equal(["shippingFee"], await ReadErrorFieldsAsync(confirmWithoutFee));
        }

        using (var cancelWithoutNote = await _sales.PostAsJsonAsync(
            StatusPath(order.Id), new ChangeOrderStatusRequest(OrderStatus.Cancelled, opened.Version, null, "   "), _jsonOptions))
        {
            Assert.Equal(["note"], await ReadErrorFieldsAsync(cancelWithoutNote));
        }

        using (var badTransition = await _sales.PostAsJsonAsync(
            StatusPath(order.Id), new ChangeOrderStatusRequest(OrderStatus.Shipping, opened.Version, null, null), _jsonOptions))
        {
            Assert.Equal(["status"], await ReadErrorFieldsAsync(badTransition));
        }

        // Confirm with 50,000 shipping fee, mark paid, then change shipping fee to 80,000.
        using (var confirm = await _sales.PostAsJsonAsync(
            StatusPath(order.Id),
            new ChangeOrderStatusRequest(OrderStatus.Confirmed, opened.Version, 50_000m, "Đã xác nhận"),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, confirm.StatusCode);
        }

        var afterConfirm = await GetDetailAsync(order.Id);
        using (var pay = await _administrator.PutAsJsonAsync(
            PaymentPath(order.Id), new UpdateOrderPaymentRequest(true, afterConfirm.Version), _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, pay.StatusCode);
        }

        var afterPay = await GetDetailAsync(order.Id);
        Assert.Equal((1_050_000m, 1_050_000m, 0m, PaymentStatus.Paid),
            (afterPay.Total, afterPay.PaidAmount, afterPay.AmountDue, afterPay.PaymentStatus));

        using (var raiseFee = await _sales.PutAsJsonAsync(
            ShippingFeePath(order.Id), new UpdateShippingFeeRequest(80_000m, afterPay.Version), _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, raiseFee.StatusCode);
        }

        var afterRaiseFee = await GetDetailAsync(order.Id);
        Assert.Equal((1_080_000m, 1_050_000m, 30_000m, PaymentStatus.Unpaid),
            (afterRaiseFee.Total, afterRaiseFee.PaidAmount, afterRaiseFee.AmountDue, afterRaiseFee.PaymentStatus));

        // Add internal note (no version required).
        using (var addNote = await _sales.PostAsJsonAsync(
            NotesPath(order.Id), new AddOrderNoteRequest("Ghi chú nội bộ bí mật"), _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, addNote.StatusCode);
        }

        // History is newest first and carries user emails and timestamps.
        var withHistory = await GetDetailAsync(order.Id);
        Assert.Equal(5, withHistory.History.Count);
        Assert.Equal(OrderLogKind.Note, withHistory.History[0].Kind);
        Assert.Equal("Ghi chú nội bộ bí mật", withHistory.History[0].Note);
        Assert.Equal(ApiFixture.EmailFor(RoleNames.Sales), withHistory.History[0].UserEmail);

        Assert.Equal(OrderLogKind.ShippingFee, withHistory.History[1].Kind);
        Assert.Equal(80_000m, withHistory.History[1].Amount);
        Assert.Equal(ApiFixture.EmailFor(RoleNames.Sales), withHistory.History[1].UserEmail);

        Assert.Equal(OrderLogKind.Payment, withHistory.History[2].Kind);
        Assert.Equal(1_050_000m, withHistory.History[2].Amount);
        Assert.Equal(ApiFixture.EmailFor(RoleNames.Administrator), withHistory.History[2].UserEmail);

        Assert.Equal(OrderLogKind.Status, withHistory.History[3].Kind);
        Assert.Equal(OrderStatus.Confirmed, withHistory.History[3].Status);
        Assert.Equal(OrderLogKind.Status, withHistory.History[4].Kind);
        Assert.Equal(OrderStatus.New, withHistory.History[4].Status);
        Assert.Null(withHistory.History[4].UserEmail);

        // Customer tracking returns ONLY status entries and NEVER exposes notes.
        using var lookup = await _anonymous.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest(order.Code, "0912345678"), _jsonOptions);
        lookup.EnsureSuccessStatusCode();
        var trackingJson = await lookup.Content.ReadAsStringAsync();
        Assert.DoesNotContain("Ghi chú nội bộ bí mật", trackingJson, StringComparison.Ordinal);
        var tracking = JsonSerializer.Deserialize<OrderTrackingDto>(trackingJson, _jsonOptions)!;
        Assert.Equal([OrderStatus.New, OrderStatus.Confirmed], tracking.History.Select(item => item.Status));

        // Cancel order -> marking paid is rejected, marking unpaid succeeds (refund).
        using (var cancel = await _sales.PostAsJsonAsync(
            StatusPath(order.Id),
            new ChangeOrderStatusRequest(OrderStatus.Cancelled, withHistory.Version, null, "Hoàn tiền"),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, cancel.StatusCode);
        }

        var cancelled = await GetDetailAsync(order.Id);
        using (var payCancelled = await _sales.PutAsJsonAsync(
            PaymentPath(order.Id), new UpdateOrderPaymentRequest(true, cancelled.Version), _jsonOptions))
        {
            Assert.Equal(["isPaid"], await ReadErrorFieldsAsync(payCancelled));
        }

        using (var unpayCancelled = await _sales.PutAsJsonAsync(
            PaymentPath(order.Id), new UpdateOrderPaymentRequest(false, cancelled.Version), _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, unpayCancelled.StatusCode);
        }

        var refunded = await GetDetailAsync(order.Id);
        Assert.Equal((0m, PaymentStatus.Unpaid), (refunded.PaidAmount, refunded.PaymentStatus));
    }

    [Fact]
    public async Task SearchMatchesCodePhoneInAnyFormatAndAccentInsensitiveNameAndCountsWorkAsync()
    {
        var key = NextNumber();
        var product = await CreateProductAsync(stock: 10, priceVnd: 500_000m);
        var order = await PlaceCustomerOrderAsync(
            [new(product.Id, 2)],
            1_000_000m,
            customerName: $"Đặng Đình Dũng {key}",
            phone: "+84 912 345 678");

        var byCode = await SearchAsync($"search={Uri.EscapeDataString(order.Code.ToLowerInvariant())}");
        var byFormattedPhone = await SearchAsync($"search={Uri.EscapeDataString("0912-345-678")}");
        var byInternationalPhone = await SearchAsync($"search={Uri.EscapeDataString("+84 912 345 678")}");
        var byAsciiName = await SearchAsync($"search={Uri.EscapeDataString($"dang dung {key}")}");

        Assert.Contains(byCode.Items, item => item.Id == order.Id);
        Assert.Contains(byFormattedPhone.Items, item => item.Id == order.Id);
        Assert.Contains(byInternationalPhone.Items, item => item.Id == order.Id);
        var matched = Assert.Single(byAsciiName.Items, item => item.Id == order.Id);
        Assert.Equal(2, matched.ItemCount);

        var counts = (await _sales.GetFromJsonAsync<OrderCountsDto>(
            new Uri("/api/admin/orders/counts", UriKind.Relative), _jsonOptions))!;
        Assert.True(counts.New >= 1);
    }

    [Fact]
    public async Task AccessRulesDenyAnonymousAndWarehouseOnEveryAdminOrdersEndpointAsync()
    {
        var version = new byte[] { 1, 2, 3, 4 };
        await AssertAccessDeniedAsync(_anonymous, HttpStatusCode.Unauthorized);
        await AssertAccessDeniedAsync(_warehouse, HttpStatusCode.Forbidden);

        async Task AssertAccessDeniedAsync(HttpClient client, HttpStatusCode expected)
        {
            using var list = await client.GetAsync(_adminOrdersPath);
            using var counts = await client.GetAsync(new Uri("/api/admin/orders/counts", UriKind.Relative));
            using var detail = await client.GetAsync(new Uri("/api/admin/orders/1", UriKind.Relative));
            using var status = await client.PostAsJsonAsync(
                StatusPath(1), new ChangeOrderStatusRequest(OrderStatus.Confirmed, version, 0m, null), _jsonOptions);
            using var fee = await client.PutAsJsonAsync(
                ShippingFeePath(1), new UpdateShippingFeeRequest(0m, version), _jsonOptions);
            using var payment = await client.PutAsJsonAsync(
                PaymentPath(1), new UpdateOrderPaymentRequest(true, version), _jsonOptions);
            using var note = await client.PostAsJsonAsync(
                NotesPath(1), new AddOrderNoteRequest("Note"), _jsonOptions);

            Assert.All(
                [list, counts, detail, status, fee, payment, note],
                response => Assert.Equal(expected, response.StatusCode));
        }
    }

    private static int NextNumber() => Interlocked.Increment(ref _lastNumber);

    private static Uri StatusPath(int id) => new($"/api/admin/orders/{id}/status", UriKind.Relative);

    private static Uri ShippingFeePath(int id) => new($"/api/admin/orders/{id}/shipping-fee", UriKind.Relative);

    private static Uri PaymentPath(int id) => new($"/api/admin/orders/{id}/payment", UriKind.Relative);

    private static Uri NotesPath(int id) => new($"/api/admin/orders/{id}/notes", UriKind.Relative);

    private static async Task<string[]> ReadErrorFieldsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return [.. problem.GetProperty("errors").EnumerateObject().Select(item => item.Name)];
    }

    private async Task<AdminOrderDetailDto> GetDetailAsync(int id) =>
        (await _sales.GetFromJsonAsync<AdminOrderDetailDto>(
            new Uri($"/api/admin/orders/{id}", UriKind.Relative), _jsonOptions))!;

    private async Task<PagedResult<AdminOrderSummaryDto>> SearchAsync(string query) =>
        (await _sales.GetFromJsonAsync<PagedResult<AdminOrderSummaryDto>>(
            new Uri($"/api/admin/orders?{query}", UriKind.Relative), _jsonOptions))!;

    private async Task<(int Id, string Code)> PlaceCustomerOrderAsync(
        CartItemRequest[] items,
        decimal expectedTotal,
        string customerName = "Nguyễn Văn Khách",
        string phone = "0912345678")
    {
        var requestId = Guid.NewGuid();
        var request = new PlaceOrderRequest(
            requestId,
            Language.Vi,
            customerName,
            phone,
            "customer@example.com",
            "VN",
            "Hà Nội",
            "123 Phố Huế",
            null,
            PaymentMethod.BankTransfer,
            HasConsented: true,
            items,
            expectedTotal);
        using var customer = await api.CreateConfirmedCustomerAsync();
        using var response = await customer.PostAsJsonAsync(_publicOrdersPath, request, _jsonOptions);
        response.EnsureSuccessStatusCode();
        var tracking = (await response.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var id = await context.Orders
            .Where(order => order.RequestId == requestId)
            .Select(order => order.Id)
            .SingleAsync();
        return (id, tracking.Code);
    }

    private async Task<int> InsertOrderWithLinesAsync(params (int ProductId, string Sku, int Quantity, decimal Price)[] lines)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var now = DateTimeOffset.UtcNow;
        var order = new Order
        {
            RequestId = Guid.NewGuid(),
            Code = OrderCode.Create(now),
            Language = Language.Vi,
            CustomerName = "Khách nhiều dòng",
            Phone = "0912345678",
            CountryCode = "VN",
            Province = "Hà Nội",
            Address = "123 Phố Huế",
            CurrencyCode = CurrencyCode.Vnd,
            PaymentMethod = PaymentMethod.BankTransfer,
            ConsentAt = now,
            CreatedAt = now,
        };
        foreach (var (productId, sku, quantity, price) in lines)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = productId,
                Sku = sku,
                ProductName = $"Sản phẩm {sku}",
                Quantity = quantity,
                OriginalUnitPrice = price,
                DiscountPercent = 0,
                UnitPrice = price,
            });
        }

        order.RecalculateTotal();
        order.Logs.Add(new OrderLog { Kind = OrderLogKind.Status, Status = OrderStatus.New, CreatedAt = now });
        context.Orders.Add(order);
        await context.SaveChangesAsync();
        return order.Id;
    }

    private async Task<int> ReadStockAsync(int productId)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var stock = await context.Products.Where(item => item.Id == productId).Select(item => item.Stock).SingleAsync();
        Assert.Equal(stock, await context.StockMovements.Where(item => item.ProductId == productId)
            .SumAsync(item => item.Quantity));
        return stock;
    }

    private async Task SetStockAsync(int productId, int stock)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = await context.Products.SingleAsync(item => item.Id == productId);
        var email = ApiFixture.EmailFor(RoleNames.Administrator);
        var userId = await context.Users.Where(user => user.Email == email).Select(user => user.Id).SingleAsync();
        product.CorrectStock(stock, userId, DateTimeOffset.UtcNow);
        await context.SaveChangesAsync();
    }

    private async Task<ProductDto> CreateProductAsync(int stock, decimal priceVnd)
    {
        var number = NextNumber();
        var request = new SaveProductRequest(
            $"AORD-{number:D4}",
            _categoryId,
            _brandId,
            stock,
            12,
            false,
            true,
            priceVnd,
            40m,
            [],
            new($"Sản phẩm xử lý {number}", $"san-pham-xu-ly-{number}", string.Empty),
            new($"Admin order product {number}", $"admin-order-product-{number}", string.Empty));
        using var response = await _administrator.PostAsJsonAsync(
            new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<(int CategoryId, int BrandId)> AddCategoryAndBrandAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var key = Guid.NewGuid().ToString("N");
        var category = new Category
        {
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = key, Slug = key },
                new CategoryTranslation { Language = Language.En, Name = key, Slug = key },
            },
        };
        var brand = new Brand { Name = key, Slug = key };
        context.AddRange(category, brand);
        await context.SaveChangesAsync();
        return (category.Id, brand.Id);
    }
}
