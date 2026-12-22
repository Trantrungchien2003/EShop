using System.Globalization;
using System.Text.RegularExpressions;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Chats.Checks;

internal static partial class ChatSpecClaims
{
    private const RegexOptions Options = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;

    [GeneratedRegex(@"\b(?:không(?!\s+(?:dây|cần\s+(?:mực|ruy[ -]băng))\b)|chưa|ngoại trừ|no|not|without|" +
        @"\w+n['’]t|except|cannot|unlike|thay vì|instead of)\b", Options)]
    private static partial Regex Negation();

    [GeneratedRegex(@"(?<!\d)[.,]|[.,](?!\d)|[\r\n;!?]|\b(?:nhưng|tuy nhiên|but|however)\b", Options)]
    private static partial Regex ClauseBreak();

    [GeneratedRegex(@"\b(?:tùy chọn|optional)\b", Options)]
    private static partial Regex Optional();

    [GeneratedRegex(@"\b(?:thay vì|instead of|cannot|can't|unlike)\b", Options)]
    private static partial Regex Exclusion();

    [GeneratedRegex(@"\w+", Options)]
    private static partial Regex Word();

    internal static bool IsNegated(string text, int index, int window)
    {
        var before = ClauseBreak().Split(text[..index])[^1];
        var negative = Negation().Matches(before).LastOrDefault();
        return negative is not null && Word().Count(before.AsSpan(negative.Index + negative.Length)) < window;
    }

    private static bool Excluded(string text, int index)
    {
        var before = ClauseBreak().Split(text[..index])[^1];
        var after = ClauseBreak().Split(text[index..])[0];
        // A trailing "optional" can qualify a comma-separated list of ports.
        return Optional().IsMatch(before + after) || OptionalList().IsMatch(text.AsSpan(index))
            || Exclusion().IsMatch(before) || IsNegated(text, index, 5);
    }

    [GeneratedRegex(@"^(?:(?:LAN|Bluetooth|Wi-?Fi|USB|RS-?232|NFC|4G|và|and|are|is|là)\b[,\s]*)+\b(?:optional|tùy chọn)\b", Options)]
    private static partial Regex OptionalList();

    [GeneratedRegex(@"\b(?:màn hình|screen|display)\b", Options)]
    private static partial Regex Screen();

    [GeneratedRegex(@"\b(?:in|print\w*|thanh toán|payment|pay)\b[^.;\n]{0,35}$", Options)]
    private static partial Regex PrintedCode();

    [GeneratedRegex(@"\b(?:quét|đọc|read\w*|scan\w*)\b[^.;\n]{0,25}$", Options)]
    private static partial Regex Scan();

    [GeneratedRegex(@"^\s*(?:payments?|thanh toán)\b", Options)]
    private static partial Regex Payment();

    private const string Duration = @"(?<duration>\d+)[\s-]*(?<unit>tháng|months?|năm|years?)";
    private const string Capacity = @"(?<capacity>\d+)\s*GB";
    private const string Memory = @"(?<memory>RAM|ROM|bộ nhớ(?: trong)?|storage)";
    private const string Width = @"(?<width>\d+)\s*mm(?!\s*/)";
    private const string Gap = @"[\s:=*-]*(?:là\s+|of\s+|is\s+)?";

    [GeneratedRegex(
        @"\b(?:"
        + @"(?:bảo hành|warranty)[^\d.,;\n]{0,15}" + Duration + @"|" + Duration + @"\s*(?:bảo hành|warranty)"
        + @"|(?<speed>\d+)\s*mm\s*/\s*(?:s|giây)"
        + @"|(?:khổ(?: giấy)?|giấy|paper(?: width)?)" + Gap + Width + @"|" + Width + @"\s*(?:paper|giấy)"
        + @"|(?<![x×]\s*)(?<width>58|80|110)\s*mm(?!\s*/)"
        + @"|(?<connection>USB|LAN|RS-?232|Bluetooth|Wi-?Fi|2[.,]4\s*G(?:Hz)?|(?<!2[.,])4G|NFC)"
        + @"|(?<barcode>1D|2D|QR)"
        + @"|(?<battery>\d+(?:[.,]\d{3})*)\s*mAh"
        + @"|(?<screen>\d+(?:[.,]\d+)?)[\s-]*(?<inch>inch(?:es)?|in|[""″])"
        + @"|" + Memory + Gap + Capacity + @"|" + Capacity + @"\s*" + Memory
        + @"|(?<os>Android|Windows)(?:\s+(?<version>\d+(?:\.\d+)?))?"
        + @"|(?<resolution>\d+)\s*dpi"
        + @"|(?<direct>direct thermal|nhiệt trực tiếp)|(?<transfer>thermal transfer|truyền nhiệt|in chuyển nhiệt)"
        + @"|(?<slots>\d+)\s*(?:ngăn|ô)\s+(?:đựng\s+)?tiền\s+(?<kind>giấy|xu)"
        + @"|(?<processor>RK\d{4}|MTK\d+\w*|Qualcomm SM\d+|Intel Core i\d(?: Gen \d+)?|Octa-core)"
        + @"|(?<discount>\d+(?:[.,]\d+)?)\s*%"
        + @"|(?<stock>hết hàng|out of stock|còn hàng|in stock)"
        + @")(?!\w)", Options)]
    private static partial Regex Claims();

    public static void Check(string segment, ChatCheckProduct product, Language language, bool claimsSpecs, List<string> problems)
    {
        foreach (Match claim in Claims().Matches(segment))
        {
            if (Excluded(segment, claim.Index))
            {
                continue;
            }

            var groups = claim.Groups;
            if (groups["duration"].Success)
            {
                var years = groups["unit"].Value.ToUpperInvariant() is "NĂM" or "YEAR" or "YEARS";
                if (!int.TryParse(groups["duration"].Value, out var duration)
                    || (long)duration * (years ? 12 : 1) != product.WarrantyMonths)
                {
                    problems.Add($"{product.Sku} warranty is {product.WarrantyMonths} months, not {claim.Value}");
                }

                continue;
            }

            if (groups["stock"].Success)
            {
                var available = claim.Value.ToUpperInvariant() is "CÒN HÀNG" or "IN STOCK";
                if (available != (product.Stock > 0))
                {
                    problems.Add($"{product.Sku} incorrect stock: {claim.Value}");
                }

                continue;
            }

            if (groups["discount"].Success)
            {
                if (!Number(groups["discount"].Value, out var percent) || percent != (product.DiscountPercent ?? 0))
                {
                    problems.Add($"{product.Sku} incorrect discount: {claim.Value}");
                }

                continue;
            }

            if (!claimsSpecs)
            {
                continue;
            }

            if (groups["screen"].Success)
            {
                var unit = groups["inch"].Value.ToUpperInvariant();
                if ((unit == "IN" && (language == Language.Vi || !Screen().IsMatch(segment)))
                    || (unit == "\"" && (!Screen().IsMatch(segment) || segment[..claim.Index].Count(c => c == '"') % 2 != 0)))
                {
                    continue;
                }

                var size = groups["screen"].Value;
                if (!Number(size, out var inches) || !product.Specs.TryGetValue("screenSize", out var sizes)
                    || !sizes.Any(value => Number(value, out var actual) && actual == inches))
                {
                    problems.Add($"{product.Sku} has no screenSize value {size}");
                }

                continue;
            }

            if (claim.Value.Equals("QR", StringComparison.OrdinalIgnoreCase)
                && (PrintedCode().IsMatch(segment.AsSpan(0, claim.Index)) || Payment().IsMatch(segment.AsSpan(claim.Index + claim.Length)))
                && !Scan().IsMatch(segment.AsSpan(0, claim.Index)))
            {
                continue;
            }

            var (key, value) = Normalize(groups);
            if (!product.HasSpec(key, value)
                && !(key is "operatingSystem" or "processor" && product.Specs.TryGetValue(key, out var specs)
                    && specs.Any(spec => spec.StartsWith(value + " ", StringComparison.OrdinalIgnoreCase))))
            {
                problems.Add($"{product.Sku} has no {key} value {value}");
            }
        }
    }

    private static bool Number(string value, out decimal number) =>
        decimal.TryParse(value.Replace(',', '.'), NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out number);

    private static (string Key, string Value) Normalize(GroupCollection groups)
    {
        if (groups["connection"].Success)
        {
            var connection = groups["connection"].Value.ToUpperInvariant().Replace("-", "", StringComparison.Ordinal);
            return ("connectivity", connection.StartsWith('2') ? "2.4G" : connection);
        }

        if (groups["barcode"].Success)
        {
            return ("barcodeTypes", groups["barcode"].Value.Equals("1D", StringComparison.OrdinalIgnoreCase) ? "1D" : "2D");
        }

        if (groups["battery"].Success)
        {
            return ("batteryMah", groups["battery"].Value.Replace(",", "", StringComparison.Ordinal)
                .Replace(".", "", StringComparison.Ordinal));
        }

        if (groups["memory"].Success)
        {
            return (groups["memory"].Value.Equals("RAM", StringComparison.OrdinalIgnoreCase) ? "memory" : "storage",
                groups["capacity"].Value + "GB");
        }

        if (groups["slots"].Success)
        {
            return (groups["kind"].Value.Equals("giấy", StringComparison.OrdinalIgnoreCase) ? "billSlots" : "coinSlots",
                groups["slots"].Value);
        }

        if (groups["os"].Success)
        {
            var version = groups["version"];
            return ("operatingSystem", groups["os"].Value + (version.Success ? " " + version.Value : ""));
        }

        if (groups["processor"].Success)
        {
            return ("processor", groups["processor"].Value);
        }

        if (groups["resolution"].Success)
        {
            return ("printResolution", groups["resolution"].Value + " DPI");
        }

        if (groups["direct"].Success || groups["transfer"].Success)
        {
            return ("printMethod", groups["direct"].Success ? "directThermal" : "thermalTransfer");
        }

        return groups["speed"].Success
            ? ("printSpeed", groups["speed"].Value + "mm/s")
            : ("paperWidth", groups["width"].Value + "mm");
    }
}
