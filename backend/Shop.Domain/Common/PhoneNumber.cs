using System.Text;
using System.Text.RegularExpressions;

namespace Shop.Domain.Common;

/// <summary>Normalizes and validates Vietnamese and international phone numbers.</summary>
public static partial class PhoneNumber
{
    public static string? Normalize(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        var cleaned = StripFormatting(text);
        if (cleaned.Length == 0)
        {
            return null;
        }

        if (cleaned.StartsWith("00", StringComparison.Ordinal))
        {
            cleaned = string.Concat("+", cleaned.AsSpan(2));
        }

        if (cleaned.StartsWith("+84", StringComparison.Ordinal))
        {
            // Country code +84 is always Vietnam; require 11-12 digits in total (84 + 9 or 10 digits).
            if (cleaned.Length is not (12 or 13))
            {
                return null;
            }

            cleaned = string.Concat("0", cleaned.AsSpan(3));
        }
        else if (cleaned.StartsWith("84", StringComparison.Ordinal) && cleaned.Length is 11 or 12)
        {
            cleaned = string.Concat("0", cleaned.AsSpan(2));
        }

        return VietnamesePattern().IsMatch(cleaned) || ForeignPattern().IsMatch(cleaned)
            ? cleaned
            : null;
    }

    public static string? NormalizePrefix(string text)
    {
        if (Normalize(text) is { } number) return number;
        var prefix = StripFormatting(text);
        if (prefix.StartsWith("00", StringComparison.Ordinal)) prefix = "+" + prefix[2..];
        if (prefix.StartsWith("+84", StringComparison.Ordinal)) prefix = "0" + prefix[3..];
        else if (prefix.StartsWith("84", StringComparison.Ordinal)) prefix = "0" + prefix[2..];
        return prefix.Length > 0 && prefix.TrimStart('+').All(char.IsAsciiDigit) ? prefix : null;
    }

    private static string StripFormatting(string text)
    {
        var result = new StringBuilder(text.Length);
        foreach (var character in text)
        {
            if (!char.IsWhiteSpace(character) && character is not ('.' or '-' or '(' or ')'))
            {
                result.Append(character);
            }
        }

        return result.ToString();
    }

    [GeneratedRegex("^0[1-9][0-9]{8,9}$", RegexOptions.CultureInvariant)]
    private static partial Regex VietnamesePattern();

    [GeneratedRegex(@"^\+[1-9][0-9]{7,14}$", RegexOptions.CultureInvariant)]
    private static partial Regex ForeignPattern();
}
