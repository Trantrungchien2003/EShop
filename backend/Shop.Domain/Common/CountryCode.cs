using System.Text.RegularExpressions;

namespace Shop.Domain.Common;

/// <summary>Validates two-letter delivery country codes and maps them to order currency.</summary>
public static partial class CountryCode
{
    public const string Vietnam = "VN";

    public static string? Normalize(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        var normalized = text.Trim().ToUpperInvariant();
        return Pattern().IsMatch(normalized) ? normalized : null;
    }

    public static CurrencyCode CurrencyFor(string countryCode) =>
        string.Equals(countryCode, Vietnam, StringComparison.Ordinal)
            ? CurrencyCode.Vnd
            : CurrencyCode.Usd;

    [GeneratedRegex("^[A-Z]{2}$", RegexOptions.CultureInvariant)]
    private static partial Regex Pattern();
}
