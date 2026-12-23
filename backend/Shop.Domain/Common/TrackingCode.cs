using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace Shop.Domain.Common;

/// <summary>Customer-facing codes for orders and repair tickets.</summary>
public static class TrackingCode
{
    public const string Alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

    public const int RandomLength = 5;

    private static readonly TimeSpan _vietnamOffset = TimeSpan.FromHours(7);

    public static string Create(string prefix, DateTimeOffset at)
    {
        var vietnamDate = at.ToOffset(_vietnamOffset).ToString("yyMMdd", CultureInfo.InvariantCulture);
        var suffix = RandomNumberGenerator.GetString(Alphabet, RandomLength);
        return string.Concat(prefix, vietnamDate, suffix);
    }

    public static string Normalize(string text)
    {
        ArgumentNullException.ThrowIfNull(text);

        var result = new StringBuilder(text.Length);
        foreach (var character in text.Trim())
        {
            if (!char.IsWhiteSpace(character) && character != '-')
            {
                result.Append(char.ToUpperInvariant(character));
            }
        }

        return result.ToString();
    }
}
