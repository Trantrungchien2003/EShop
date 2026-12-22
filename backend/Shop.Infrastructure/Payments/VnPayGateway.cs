using System.Globalization;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using Shop.Application.Payments;
using Shop.Domain.Common;
using Shop.Infrastructure.Notifications;

namespace Shop.Infrastructure.Payments;

/// <summary>
/// VNPay payment API 2.1.0. Parameters are sorted by name (ordinal), each name and value is encoded with
/// <see cref="WebUtility.UrlEncode(string)"/> as in VNPay's own .NET sample, and the joined text is signed with
/// HMAC-SHA512. The same text is the query string, so what is signed is exactly what is sent.
/// </summary>
public sealed class VnPayGateway(IOptions<VnPayOptions> options, IOptions<SiteOptions> site) : IVnPayGateway
{
    public const string Version = "2.1.0";

    private const string HashName = "vnp_SecureHash";

    private const string HashTypeName = "vnp_SecureHashType";

    private const string DateFormat = "yyyyMMddHHmmss";

    private static readonly TimeSpan _vietnamOffset = TimeSpan.FromHours(7);

    private readonly VnPayOptions _options = options.Value;

    public bool IsEnabled =>
        !string.IsNullOrWhiteSpace(_options.TmnCode) && !string.IsNullOrWhiteSpace(_options.HashSecret);

    public string CreatePaymentUrl(VnPayPaymentRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        if (!IsEnabled)
        {
            throw new InvalidOperationException("VNPay is not configured.");
        }

        var language = request.Language == Language.En ? "en" : "vi";
        var parameters = new SortedDictionary<string, string>(StringComparer.Ordinal)
        {
            ["vnp_Version"] = Version,
            ["vnp_Command"] = "pay",
            ["vnp_TmnCode"] = _options.TmnCode,
            ["vnp_Amount"] = ToMinorUnits(request.Amount),
            ["vnp_CurrCode"] = "VND",
            ["vnp_TxnRef"] = request.Reference,
            ["vnp_OrderInfo"] = request.OrderInfo,
            ["vnp_OrderType"] = "other",
            ["vnp_Locale"] = request.Language == Language.En ? "en" : "vn",
            ["vnp_ReturnUrl"] = BuildReturnUrl(language),
            ["vnp_IpAddr"] = request.IpAddress,
            ["vnp_CreateDate"] = FormatDate(request.CreatedAt),
            ["vnp_ExpireDate"] = FormatDate(request.ExpiresAt),
        };

        var query = BuildSignedText(parameters);
        return $"{_options.PaymentUrl}?{query}&{HashName}={Sign(query, _options.HashSecret)}";
    }

    public VnPayCallback? ReadCallback(IEnumerable<KeyValuePair<string, string>> parameters)
    {
        ArgumentNullException.ThrowIfNull(parameters);
        if (!IsEnabled)
        {
            return null;
        }

        var signed = new SortedDictionary<string, string>(StringComparer.Ordinal);
        string? receivedHash = null;
        foreach (var (name, value) in parameters)
        {
            if (name == HashName)
            {
                receivedHash = value;
            }
            else if (name != HashTypeName && name.StartsWith("vnp_", StringComparison.Ordinal))
            {
                // A repeated name would let someone send two values and have each side read a different one.
                if (!signed.TryAdd(name, value))
                {
                    return null;
                }
            }
        }

        if (string.IsNullOrEmpty(receivedHash) || !IsHex(receivedHash))
        {
            return null;
        }

        var expected = Convert.FromHexString(Sign(BuildSignedText(signed), _options.HashSecret));
        if (!CryptographicOperations.FixedTimeEquals(expected, Convert.FromHexString(receivedHash)))
        {
            return null;
        }

        if (!signed.TryGetValue("vnp_TmnCode", out var tmnCode) || tmnCode != _options.TmnCode
            || !signed.TryGetValue("vnp_TxnRef", out var reference) || string.IsNullOrEmpty(reference)
            || !signed.TryGetValue("vnp_ResponseCode", out var responseCode) || string.IsNullOrEmpty(responseCode)
            || !signed.TryGetValue("vnp_Amount", out var amountText)
            || !long.TryParse(amountText, NumberStyles.None, CultureInfo.InvariantCulture, out var minorUnits))
        {
            return null;
        }

        return new VnPayCallback(
            reference,
            minorUnits / 100m,
            responseCode,
            signed.GetValueOrDefault("vnp_TransactionStatus"),
            signed.GetValueOrDefault("vnp_TransactionNo"),
            signed.GetValueOrDefault("vnp_BankCode"));
    }

    /// <summary>The text VNPay signs: <c>name=value</c> pairs joined with &amp;, empty values left out.</summary>
    public static string BuildSignedText(IEnumerable<KeyValuePair<string, string>> sortedParameters)
    {
        var text = new StringBuilder();
        foreach (var (name, value) in sortedParameters)
        {
            if (string.IsNullOrEmpty(value))
            {
                continue;
            }

            if (text.Length > 0)
            {
                text.Append('&');
            }

            text.Append(WebUtility.UrlEncode(name)).Append('=').Append(WebUtility.UrlEncode(value));
        }

        return text.ToString();
    }

    public static string Sign(string text, string secret)
    {
        var hash = HMACSHA512.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(text));
        return Convert.ToHexStringLower(hash);
    }

    private static string ToMinorUnits(decimal amount)
    {
        var minorUnits = amount * 100m;
        if (amount <= 0m || amount != decimal.Truncate(amount))
        {
            throw new ArgumentOutOfRangeException(nameof(amount), amount, "VNPay needs a positive whole VND amount.");
        }

        return minorUnits.ToString("0", CultureInfo.InvariantCulture);
    }

    private static string FormatDate(DateTimeOffset value) =>
        value.ToOffset(_vietnamOffset).ToString(DateFormat, CultureInfo.InvariantCulture);

    private static bool IsHex(string value) =>
        value.Length % 2 == 0 && value.All(char.IsAsciiHexDigit);

    private string BuildReturnUrl(string language) =>
        string.Concat(site.Value.BaseUrl.TrimEnd('/'), _options.ReturnPath.Replace("{lang}", language, StringComparison.Ordinal));
}
