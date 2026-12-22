using Microsoft.Extensions.Options;
using Shop.Application.Payments;
using Shop.Domain.Common;
using Shop.Infrastructure.Notifications;
using Shop.Infrastructure.Payments;

namespace Shop.Tests.Infrastructure.Payments;

public class VnPayGatewayTests
{
    private const string TmnCode = "TESTCODE";

    private const string Secret = "SECRET0123456789";

    private static readonly DateTimeOffset _createdAt = new(2026, 12, 22, 3, 4, 5, TimeSpan.Zero);

    [Fact]
    public void SignsWithHmacSha512InLowercaseHex()
    {
        // Computed separately with Node.js crypto.createHmac('sha512', secret).
        const string Text = "vnp_Amount=12345600&vnp_OrderInfo=Thanh+toan+don+hang+ES261222ABCDE"
            + "&vnp_ReturnUrl=https%3A%2F%2Fshop.example%2Fvi%2Fpayment-result";

        Assert.Equal(
            "27c50c60a921a0c28e755c52c87153cde68e22d2ddd0a83140d35645d7880a29"
            + "e408b94c5bf67c4dbcefd5e8fc0f466f5dc0c1df17df77e20d500e2f94a92e82",
            VnPayGateway.Sign(Text, Secret));
    }

    [Fact]
    public void PaymentUrlSortsEncodesAndSignsTheParameters()
    {
        var url = new Uri(Gateway().CreatePaymentUrl(Request(Language.Vi)));

        Assert.Equal("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html", url.GetLeftPart(UriPartial.Path));
        var pairs = url.Query.TrimStart('?').Split('&');
        var names = pairs.Select(pair => pair.Split('=')[0]).ToArray();
        Assert.Equal("vnp_SecureHash", names[^1]);
        Assert.Equal(names[..^1].Order(StringComparer.Ordinal), names[..^1]);

        var values = pairs.ToDictionary(pair => pair.Split('=')[0], pair => pair.Split('=')[1]);
        Assert.Equal("2.1.0", values["vnp_Version"]);
        Assert.Equal("pay", values["vnp_Command"]);
        Assert.Equal(TmnCode, values["vnp_TmnCode"]);
        Assert.Equal("123456700", values["vnp_Amount"]);
        Assert.Equal("VND", values["vnp_CurrCode"]);
        Assert.Equal("Thanh+toan+don+hang+ES1", values["vnp_OrderInfo"]);
        Assert.Equal("vn", values["vnp_Locale"]);
        Assert.Equal("https%3A%2F%2Fshop.example%2Fvi%2Fpayment-result", values["vnp_ReturnUrl"]);
        Assert.Equal("20261222100405", values["vnp_CreateDate"]);
        Assert.Equal("20261222101905", values["vnp_ExpireDate"]);

        var signedText = string.Join('&', pairs[..^1]);
        Assert.Equal(VnPayGateway.Sign(signedText, Secret), values["vnp_SecureHash"]);
    }

    [Fact]
    public void EnglishCustomersGetTheEnglishPageAndReturnAddress()
    {
        var url = Gateway().CreatePaymentUrl(Request(Language.En));

        Assert.Contains("vnp_Locale=en", url, StringComparison.Ordinal);
        Assert.Contains("%2Fen%2Fpayment-result", url, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1000)]
    [InlineData(1000.5)]
    public void RefusesAmountsVnPayCannotTake(decimal amount)
    {
        Assert.Throws<ArgumentOutOfRangeException>(
            () => Gateway().CreatePaymentUrl(Request(Language.Vi) with { Amount = amount }));
    }

    [Fact]
    public void ReadsASignedCallback()
    {
        var callback = Gateway().ReadCallback(SignedCallback());

        Assert.NotNull(callback);
        Assert.Equal("ES1123", callback.Reference);
        Assert.Equal(1_234_567m, callback.Amount);
        Assert.Equal("14567890", callback.TransactionNo);
        Assert.Equal("NCB", callback.BankCode);
        Assert.True(callback.IsSuccessful);
    }

    [Fact]
    public void ReportsAFailedPaymentAsNotSuccessful()
    {
        var callback = Gateway().ReadCallback(SignedCallback(("vnp_ResponseCode", "24"), ("vnp_TransactionStatus", "02")));

        Assert.NotNull(callback);
        Assert.False(callback.IsSuccessful);
    }

    [Fact]
    public void IgnoresTheHashTypeAndParametersOutsideVnPay()
    {
        var parameters = SignedCallback().ToList();
        parameters.Add(new("vnp_SecureHashType", "HmacSHA512"));
        parameters.Add(new("utm_source", "mail"));

        Assert.NotNull(Gateway().ReadCallback(parameters));
    }

    [Fact]
    public void RejectsAChangedAmount()
    {
        var parameters = SignedCallback()
            .Select(pair => pair.Key == "vnp_Amount" ? new KeyValuePair<string, string>(pair.Key, "100") : pair);

        Assert.Null(Gateway().ReadCallback(parameters));
    }

    [Fact]
    public void RejectsAMissingOrMalformedSignature()
    {
        var withoutHash = SignedCallback().Where(pair => pair.Key != "vnp_SecureHash");
        var malformed = SignedCallback()
            .Select(pair => pair.Key == "vnp_SecureHash" ? new KeyValuePair<string, string>(pair.Key, "xyz") : pair);

        Assert.Null(Gateway().ReadCallback(withoutHash));
        Assert.Null(Gateway().ReadCallback(malformed));
    }

    [Fact]
    public void RejectsARepeatedParameter()
    {
        var parameters = SignedCallback().ToList();
        parameters.Add(new("vnp_Amount", "100"));

        Assert.Null(Gateway().ReadCallback(parameters));
    }

    [Fact]
    public void RejectsAnotherMerchantsCallbackEvenWhenSignedWithTheSameSecret()
    {
        Assert.Null(Gateway().ReadCallback(SignedCallback(("vnp_TmnCode", "OTHERONE"))));
    }

    [Fact]
    public void IsDisabledWithoutTheMerchantAccount()
    {
        var gateway = new VnPayGateway(Options.Create(new VnPayOptions()), Site());

        Assert.False(gateway.IsEnabled);
        Assert.Null(gateway.ReadCallback(SignedCallback()));
        Assert.Throws<InvalidOperationException>(() => gateway.CreatePaymentUrl(Request(Language.Vi)));
    }

    /// <summary>A callback signed the way VNPay signs it, with optional values replaced before signing.</summary>
    public static IEnumerable<KeyValuePair<string, string>> SignedCallback(params (string Name, string Value)[] changes)
    {
        var parameters = new SortedDictionary<string, string>(StringComparer.Ordinal)
        {
            ["vnp_Amount"] = "123456700",
            ["vnp_BankCode"] = "NCB",
            ["vnp_BankTranNo"] = "VNP14567890",
            ["vnp_CardType"] = "ATM",
            ["vnp_OrderInfo"] = "Thanh toan don hang ES1",
            ["vnp_PayDate"] = "20261222101000",
            ["vnp_ResponseCode"] = "00",
            ["vnp_TmnCode"] = TmnCode,
            ["vnp_TransactionNo"] = "14567890",
            ["vnp_TransactionStatus"] = "00",
            ["vnp_TxnRef"] = "ES1123",
        };
        foreach (var (name, value) in changes)
        {
            parameters[name] = value;
        }

        var hash = VnPayGateway.Sign(VnPayGateway.BuildSignedText(parameters), Secret);
        return [.. parameters, new("vnp_SecureHash", hash)];
    }

    private static VnPayGateway Gateway() =>
        new(Options.Create(new VnPayOptions { TmnCode = TmnCode, HashSecret = Secret }), Site());

    private static IOptions<SiteOptions> Site() => Options.Create(new SiteOptions { BaseUrl = "https://shop.example/" });

    private static VnPayPaymentRequest Request(Language language) => new(
        "ES1123",
        1_234_567m,
        "Thanh toan don hang ES1",
        language,
        "203.0.113.5",
        _createdAt,
        _createdAt.AddMinutes(15));
}
