using System.Globalization;
using System.Text.RegularExpressions;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Chats.Checks;

public readonly partial record struct ChatAmount(CurrencyCode Currency, decimal Value)
{
    public readonly record struct Occurrence(ChatAmount Amount, int Index, int Length, bool ExplicitCurrency);

    private const RegexOptions Options = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;
    private const string CurrencyToken = @"(?:US\$|\$|USD|VND|VNĐ|₫|đồng|đ)";
    private const string Number = @"[0-9]+(?:[.,][0-9]+)*";
    private const string Thousand = @"(?:nghìn|ngàn|k|thousand)";

    // Keep offsets and repeated amounts: two products may have the same price, or a budget may be repeated.
    [GeneratedRegex(@"(?<![\w.,])(?:(?<prefix>" + CurrencyToken + @")\s*)?" +
        @"(?:(?<low>" + Number + @")\s*[-–—]\s*)?(?<number>" + Number + @")" +
        @"(?:\s*(?:(?<million>triệu|tr|million)(?:\s*(?<tail>[0-9]{1,3})(?:\s*(?<tailUnit>" + Thousand + @"))?)?" +
        @"|(?<thousand>" + Thousand + @")))?(?:(?<=\d)(?<suffix>(?-i:d))|\s*(?<suffix>" + CurrencyToken + @"))?" +
        @"(?!\w|[.,]\d)", Options)]
    private static partial Regex Amounts();

    [GeneratedRegex(@"^\s*(?:lần|giờ|mã|ký tự|times|hours|cuts)\b", Options)]
    private static partial Regex CountUnit();

    [GeneratedRegex(@"\b(?:giá|price|costs?)\s*[:=]?\s*$", Options)]
    private static partial Regex PriceWord();

    public static IEnumerable<Occurrence> Find(string text)
    {
        foreach (Match match in Amounts().Matches(text))
        {
            var groups = match.Groups;
            var unit = groups["prefix"].Value + groups["suffix"].Value;
            var million = groups["million"].Success;
            var thousand = groups["thousand"];
            if (unit.Length == 0 && ((!million && !thousand.Success)
                || (thousand.Value == "K" && char.IsDigit(text[thousand.Index - 1])
                    && !PriceWord().IsMatch(text.AsSpan(0, match.Index)))
                || CountUnit().IsMatch(text.AsSpan(match.Index + match.Length))))
            {
                continue;
            }

            var currency = unit.Contains('$') || unit.Contains("USD", StringComparison.OrdinalIgnoreCase)
                ? CurrencyCode.Usd : CurrencyCode.Vnd;
            var multiplier = million ? 1_000_000m : thousand.Success ? 1_000m : 1m;
            var tail = groups["tail"].Value;
            var extra = tail.Length == 0 ? 0m
                : decimal.Parse(groups["tailUnit"].Success ? tail : tail.PadRight(3, '0'), CultureInfo.InvariantCulture) * 1_000m;
            if (groups["low"].Success)
            {
                yield return new(new(currency, Parse(groups["low"].Value, multiplier, 0)),
                    match.Index, match.Length, unit.Length > 0);
            }

            yield return new(new(currency, Parse(groups["number"].Value, multiplier, extra)),
                match.Index, match.Length, unit.Length > 0);
        }
    }

    private static decimal Parse(string number, decimal multiplier, decimal extra)
    {
        var last = number.AsSpan().LastIndexOfAny('.', ',');
        var fractional = last >= 0 && number.Length - last != 4;
        var whole = (fractional ? number[..last] : number)
            .Replace(",", "", StringComparison.Ordinal).Replace(".", "", StringComparison.Ordinal);
        var value = fractional ? whole + "." + number[(last + 1)..] : whole;
        // Even a nonsensically large quote should be reported without stopping the run.
        return decimal.TryParse(value, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var parsed)
            && parsed <= (decimal.MaxValue - extra) / multiplier ? parsed * multiplier + extra : decimal.MaxValue;
    }

    public override string ToString() =>
        FormattableString.Invariant($"{Value:0.##} {(Currency == CurrencyCode.Vnd ? "VND" : "USD")}");
}
