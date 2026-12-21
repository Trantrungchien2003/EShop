using System.Globalization;
using System.Text.RegularExpressions;
using Shop.Domain.Common;

namespace Shop.Application.ProductImports;

/// <summary>
/// Reads numbers typed the Vietnamese way (1.290.000 and 52,5) or the English way (1,290,000 and 52.5). A number that
/// can mean two amounts is refused, because a wrong price is worse than a message.
/// </summary>
public static partial class ImportNumbers
{
    public static decimal? ReadPrice(ImportCell cell, CurrencyCode currency)
    {
        if (cell.Number is { } number)
        {
            return number;
        }

        var text = CurrencySign().Replace(cell.Text, string.Empty);
        if (currency == CurrencyCode.Vnd)
        {
            return ReadWhole(text);
        }

        if (PlainDecimal().IsMatch(text))
        {
            return Parse(text.Replace(',', '.'));
        }

        if (EnglishDecimal().IsMatch(text))
        {
            return Parse(text.Replace(",", string.Empty, StringComparison.Ordinal));
        }

        return VietnameseDecimal().IsMatch(text)
            ? Parse(text.Replace(".", string.Empty, StringComparison.Ordinal).Replace(',', '.'))
            : null;
    }

    public static int? ReadInteger(ImportCell cell) =>
        (cell.Number ?? ReadWhole(cell.Text)) is { } number
            && number == decimal.Truncate(number)
            && number is >= int.MinValue and <= int.MaxValue
                ? (int)number
                : null;

    private static decimal? ReadWhole(string text)
    {
        var match = WholeNumber().Match(text);
        return match.Success
            ? Parse(match.Groups["whole"].Value
                .Replace(".", string.Empty, StringComparison.Ordinal)
                .Replace(",", string.Empty, StringComparison.Ordinal))
            : null;
    }

    private static decimal? Parse(string text) =>
        decimal.TryParse(text, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var number)
            ? number
            : null;

    [GeneratedRegex(@"\s|₫|đ|\$|VND|USD", RegexOptions.IgnoreCase)]
    private static partial Regex CurrencySign();

    // 1290000, 1.290.000 or 1,290,000, each with or without zero decimals. Not 1.290.00, where a zero is missing.
    [GeneratedRegex(
        @"^((?<whole>[0-9]+)([.,]0{1,2})?|(?<whole>[0-9]{1,3}(\.[0-9]{3})+)(,0{1,2})?|(?<whole>[0-9]{1,3}(,[0-9]{3})+)(\.0{1,2})?)$",
        RegexOptions.ExplicitCapture)]
    private static partial Regex WholeNumber();

    // 52, 52.5 or 52,50
    [GeneratedRegex(@"^[0-9]+([.,][0-9]{1,2})?$", RegexOptions.ExplicitCapture)]
    private static partial Regex PlainDecimal();

    // 1,290 or 1,290.50
    [GeneratedRegex(@"^[0-9]{1,3}(,[0-9]{3})+(\.[0-9]{1,2})?$", RegexOptions.ExplicitCapture)]
    private static partial Regex EnglishDecimal();

    // 1.290,50 or 1.290.000, but not 1.290: in English that is just over one dollar.
    [GeneratedRegex(@"^[0-9]{1,3}((\.[0-9]{3})+,[0-9]{1,2}|(\.[0-9]{3}){2,})$", RegexOptions.ExplicitCapture)]
    private static partial Regex VietnameseDecimal();
}
