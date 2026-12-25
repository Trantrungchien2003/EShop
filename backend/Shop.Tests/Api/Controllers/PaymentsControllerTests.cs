using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Carts;
using Shop.Application.Orders;
using Shop.Application.Payments;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Domain.Payments;
using Shop.Infrastructure.Payments;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class PaymentsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private const string Phone = "0987654321";

    private const decimal Price = 1_500_000m;

    private const decimal ShippingFee = 35_000m;

    private static readonly Uri _paymentPath = new("/api/payments/vnpay", UriKind.Relative);

    private static readonly Uri _returnPath = new("/api/payments/vnpay/return", UriKind.Relative);

    private static readonly Uri _lookupPath = new("/api/orders/lookup", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _anonymous = null!;

    private HttpClient _sales = null!;

    private HttpClient _administrator = null!;

    private int _productId;

    public async Task InitializeAsync()
    {
        _anonymous = api.CreateHttpsClient();
        _sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        _productId = await CreateProductAsync();
    }

    public Task DisposeAsync()
    {
        _anonymous.Dispose();
        _sales.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task StatusSaysVnPayIsOfferedAsync()
    {
        var status = await _anonymous.GetFromJsonAsync<VnPayStatusDto>(new Uri("/api/payments/vnpay/status", UriKind.Relative));

        Assert.True(status!.Enabled);
    }

    [Fact]
    public async Task OrderCanBePaidOnlyAfterStaffConfirmTheShippingFeeAsync()
    {
        var (id, code) = await PlaceOrderAsync();

        var placed = await LookUpAsync(code);
        Assert.Equal(PaymentMethod.VnPay, placed.PaymentMethod);
        Assert.False(placed.CanPayOnline);
        Assert.Null(placed.BankTransfer);

        using (var tooEarly = await _anonymous.PostAsJsonAsync(_paymentPath, PaymentRequest(code), _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Conflict, tooEarly.StatusCode);
            using var problem = JsonDocument.Parse(await tooEarly.Content.ReadAsStringAsync());
            Assert.Equal("notPayable", problem.RootElement.GetProperty("reason").GetString());
        }

        await ConfirmAsync(id);

        Assert.True((await LookUpAsync(code)).CanPayOnline);
    }

    [Fact]
    public async Task PaymentLinkAsksForTheAmountDueAndNeedsTheRightPhoneAsync()
    {
        var (id, code) = await PlaceOrderAsync();
        await ConfirmAsync(id);

        using (var wrongPhone = await _anonymous.PostAsJsonAsync(
            _paymentPath, new CreateVnPayPaymentRequest(code, "0900000000", Language.Vi), _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NotFound, wrongPhone.StatusCode);
        }

        using (var noPhone = await _anonymous.PostAsJsonAsync(
            _paymentPath, new CreateVnPayPaymentRequest(code, null, Language.Vi), _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NotFound, noPhone.StatusCode);
        }

        var url = await CreatePaymentUrlAsync(code);

        Assert.StartsWith(VnPayOptions.SandboxPaymentUrl + "?", url, StringComparison.Ordinal);
        var query = QueryHelpers.ParseQuery(new Uri(url).Query);
        Assert.Equal($"{(Price + ShippingFee) * 100:0}", query["vnp_Amount"].ToString());
        Assert.Equal(ApiFixture.VnPayTmnCode, query["vnp_TmnCode"].ToString());
        Assert.StartsWith(code, query["vnp_TxnRef"].ToString(), StringComparison.Ordinal);
        Assert.Equal("https://shop.example/vi/payment-result", query["vnp_ReturnUrl"].ToString());
    }

    [Fact]
    public async Task SuccessfulIpnMarksTheOrderPaidOnceAsync()
    {
        var (id, code) = await PlaceOrderAsync();
        await ConfirmAsync(id);
        var reference = await CreateReferenceAsync(code);

        Assert.Equal(("00", "Confirm Success"), await SendIpnAsync(Callback(reference, Price + ShippingFee)));

        var paid = await LookUpAsync(code);
        Assert.Equal(PaymentStatus.Paid, paid.PaymentStatus);
        Assert.Equal(0m, paid.AmountDue);
        Assert.False(paid.CanPayOnline);

        // VNPay may send the same answer again; it changes nothing.
        Assert.Equal("02", (await SendIpnAsync(Callback(reference, Price + ShippingFee))).RspCode);

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var payment = await context.OnlinePayments.SingleAsync(item => item.Reference == reference);
        Assert.Equal(OnlinePaymentStatus.Paid, payment.Status);
        Assert.Equal("14567890", payment.TransactionNo);
        var logs = await context.OrderLogs
            .Where(log => log.OrderId == id && log.Kind == OrderLogKind.Payment)
            .ToListAsync();
        var log = Assert.Single(logs);
        Assert.Equal(Price + ShippingFee, log.Amount);
        Assert.Null(log.UserId);
        Assert.Equal("VnPay 14567890", log.Note);
    }

    [Fact]
    public async Task IpnChecksSignatureReferenceAndAmountBeforeAnythingElseAsync()
    {
        var (id, code) = await PlaceOrderAsync();
        await ConfirmAsync(id);
        var reference = await CreateReferenceAsync(code);

        var forged = Callback(reference, Price + ShippingFee);
        forged["vnp_ResponseCode"] = "00";
        forged["vnp_SecureHash"] = new string('a', 128);
        Assert.Equal("97", (await SendIpnAsync(forged)).RspCode);
        Assert.Equal("01", (await SendIpnAsync(Callback("ES000000NOPE", Price + ShippingFee))).RspCode);
        Assert.Equal("04", (await SendIpnAsync(Callback(reference, Price))).RspCode);

        Assert.Equal(PaymentStatus.Unpaid, (await LookUpAsync(code)).PaymentStatus);
    }

    [Fact]
    public async Task CancelledPaymentLeavesTheOrderUnpaidAndAllowsAnotherTryAsync()
    {
        var (id, code) = await PlaceOrderAsync();
        await ConfirmAsync(id);
        var reference = await CreateReferenceAsync(code);

        Assert.Equal("00", (await SendIpnAsync(Callback(reference, Price + ShippingFee, responseCode: "24"))).RspCode);

        var order = await LookUpAsync(code);
        Assert.Equal(PaymentStatus.Unpaid, order.PaymentStatus);
        Assert.True(order.CanPayOnline);
        Assert.NotEqual(reference, await CreateReferenceAsync(code));
    }

    [Fact]
    public async Task ReturnPageRecordsThePaymentWhenTheIpnHasNotArrivedAsync()
    {
        var (id, code) = await PlaceOrderAsync();
        await ConfirmAsync(id);
        var reference = await CreateReferenceAsync(code);
        var query = QueryString(Callback(reference, Price + ShippingFee));

        var first = await ReturnAsync(query);
        Assert.Equal(VnPayReturnStatus.Paid, first.Status);
        Assert.Equal(code, first.OrderCode);
        Assert.Equal(PaymentStatus.Paid, (await LookUpAsync(code)).PaymentStatus);

        // Reloading the page or the IPN arriving afterwards records nothing twice.
        Assert.Equal(VnPayReturnStatus.Paid, (await ReturnAsync(query)).Status);
        Assert.Equal("02", (await SendIpnAsync(Callback(reference, Price + ShippingFee))).RspCode);
        Assert.Equal(Price + ShippingFee, await ReadPaidAmountAsync(id));
    }

    [Fact]
    public async Task ReturnPageReportsAFailedOrForgedAnswerAsync()
    {
        var (id, code) = await PlaceOrderAsync();
        await ConfirmAsync(id);
        var reference = await CreateReferenceAsync(code);

        var forged = await ReturnAsync(QueryString(Callback(reference, Price + ShippingFee)) + "&vnp_Amount=1");
        Assert.Equal(VnPayReturnStatus.Invalid, forged.Status);
        Assert.Null(forged.OrderCode);

        var cancelled = await ReturnAsync(QueryString(Callback(reference, Price + ShippingFee, responseCode: "24")));
        Assert.Equal(VnPayReturnStatus.Failed, cancelled.Status);
        Assert.Equal(PaymentStatus.Unpaid, (await LookUpAsync(code)).PaymentStatus);
    }

    [Fact]
    public async Task VnPayIsRefusedForDeliveryAbroadAsync()
    {
        var request = OrderRequest() with { CountryCode = "US" };

        using var customer = await api.CreateConfirmedCustomerAsync();
        using var response = await customer.PostAsJsonAsync(new Uri("/api/orders", UriKind.Relative), request, _jsonOptions);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static CreateVnPayPaymentRequest PaymentRequest(string code) => new(code, Phone, Language.Vi);

    private static Dictionary<string, string> Callback(string reference, decimal amount, string responseCode = "00")
    {
        var parameters = new SortedDictionary<string, string>(StringComparer.Ordinal)
        {
            ["vnp_Amount"] = $"{amount * 100:0}",
            ["vnp_BankCode"] = "NCB",
            ["vnp_OrderInfo"] = "Thanh toan don hang",
            ["vnp_PayDate"] = "20261222101000",
            ["vnp_ResponseCode"] = responseCode,
            ["vnp_TmnCode"] = ApiFixture.VnPayTmnCode,
            ["vnp_TransactionNo"] = "14567890",
            ["vnp_TransactionStatus"] = responseCode == "00" ? "00" : "02",
            ["vnp_TxnRef"] = reference,
        };
        var hash = VnPayGateway.Sign(VnPayGateway.BuildSignedText(parameters), ApiFixture.VnPayHashSecret);
        return new(parameters) { ["vnp_SecureHash"] = hash };
    }

    private static string QueryString(Dictionary<string, string> parameters) =>
        string.Join('&', parameters.Select(pair => $"{WebUtility.UrlEncode(pair.Key)}={WebUtility.UrlEncode(pair.Value)}"));

    private async Task<(string RspCode, string Message)> SendIpnAsync(Dictionary<string, string> parameters)
    {
        using var response = await _anonymous.GetAsync(
            new Uri($"/api/payments/vnpay/ipn?{QueryString(parameters)}", UriKind.Relative));
        response.EnsureSuccessStatusCode();
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return (body.RootElement.GetProperty("RspCode").GetString()!, body.RootElement.GetProperty("Message").GetString()!);
    }

    private async Task<VnPayReturnDto> ReturnAsync(string query)
    {
        using var response = await _anonymous.PostAsJsonAsync(_returnPath, new VnPayReturnRequest(query), _jsonOptions);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<VnPayReturnDto>(_jsonOptions))!;
    }

    private async Task<string> CreatePaymentUrlAsync(string code)
    {
        using var response = await _anonymous.PostAsJsonAsync(_paymentPath, PaymentRequest(code), _jsonOptions);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<VnPayPaymentDto>(_jsonOptions))!.PaymentUrl;
    }

    private async Task<string> CreateReferenceAsync(string code) =>
        QueryHelpers.ParseQuery(new Uri(await CreatePaymentUrlAsync(code)).Query)["vnp_TxnRef"].ToString();

    private async Task<OrderTrackingDto> LookUpAsync(string code)
    {
        using var response = await _anonymous.PostAsJsonAsync(_lookupPath, new LookUpOrderRequest(code, Phone), _jsonOptions);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
    }

    private async Task<decimal> ReadPaidAmountAsync(int id)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        return await context.Orders.Where(order => order.Id == id).Select(order => order.PaidAmount).SingleAsync();
    }

    private async Task ConfirmAsync(int id)
    {
        var detail = await _sales.GetFromJsonAsync<AdminOrderDetailDto>(
            new Uri($"/api/admin/orders/{id}", UriKind.Relative), _jsonOptions);
        using var response = await _sales.PostAsJsonAsync(
            new Uri($"/api/admin/orders/{id}/status", UriKind.Relative),
            new ChangeOrderStatusRequest(OrderStatus.Confirmed, detail!.Version, ShippingFee, null),
            _jsonOptions);
        response.EnsureSuccessStatusCode();
    }

    private PlaceOrderRequest OrderRequest() => new(
        Guid.NewGuid(),
        Language.Vi,
        "Khách thanh toán VNPay",
        Phone,
        null,
        "VN",
        "Hà Nội",
        "1 Tràng Tiền",
        null,
        PaymentMethod.VnPay,
        HasConsented: true,
        [new CartItemRequest(_productId, 1)],
        Price);

    private async Task<(int Id, string Code)> PlaceOrderAsync()
    {
        var request = OrderRequest();
        using var customer = await api.CreateConfirmedCustomerAsync();
        using var response = await customer.PostAsJsonAsync(new Uri("/api/orders", UriKind.Relative), request, _jsonOptions);
        response.EnsureSuccessStatusCode();
        var tracking = (await response.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var id = await context.Orders.Where(order => order.RequestId == request.RequestId).Select(order => order.Id).SingleAsync();
        return (id, tracking.Code);
    }

    private async Task<int> CreateProductAsync()
    {
        await using (var scope = api.Services.CreateAsyncScope())
        {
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

            var number = Interlocked.Increment(ref _lastNumber);
            var request = new SaveProductRequest(
                $"VNPAY-{number:D4}-{key[..6]}",
                category.Id,
                brand.Id,
                100,
                12,
                false,
                true,
                Price,
                60m,
                [],
                new($"Máy thanh toán {key}", $"may-thanh-toan-{key}", string.Empty),
                new($"Payment machine {key}", $"payment-machine-{key}", string.Empty));
            using var response = await _administrator.PostAsJsonAsync(new Uri("/api/admin/products", UriKind.Relative), request);
            response.EnsureSuccessStatusCode();
            return (await response.Content.ReadFromJsonAsync<ProductDto>())!.Id;
        }
    }
}
