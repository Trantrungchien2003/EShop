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

    [GeneratedRegex(@"\b(?:sau|giao|vận chuyển|mở cửa|đóng cửa|giờ làm việc|làm việc từ|giờ hoạt động|delivery|deliver\w*|shipping|business hours|store hours|open\w*|after|within)\b", Options)]
    private static partial Regex OtherTime();

    [GeneratedRegex(@"\b(?:giảm(?: giá)?|discount(?:ed)?|sale)\s*$", Options)]
    private static partial Regex DiscountLabel();

    [GeneratedRegex(@"^%\s*(?:off|discount)\b", Options)]
    private static partial Regex DiscountSuffix();

    [GeneratedRegex(@"\b(?:cổng|ports?|USB-[AC])\b", Options)]
    private static partial Regex Port();

    [GeneratedRegex(@"\b(\d+)\s*W\b", Options)]
    private static partial Regex Watts();

    private static string Digits(string value) =>
        value.Replace(",", "", StringComparison.Ordinal).Replace(".", "", StringComparison.Ordinal);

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
        + @"|(?<jack>3[.,]5\s*mm)|(?<connection>USB|LAN|RS-?232|Bluetooth|Wi-?Fi|2[.,]4\s*G(?:Hz)?|(?<!2[.,])4G|NFC)"
        + @"|(?<barcode>1D|2D|QR)"
        + @"|(?<battery>\d+(?:[.,]\d{3})*)\s*mAh"
        + @"|(?<screen>\d+(?:[.,]\d+)?)[\s-]*(?<inch>inch(?:es)?|in|[""″])"
        + @"|" + Memory + Gap + Capacity + @"|" + Capacity + @"\s*" + Memory
        + @"|(?<os>Android|Windows)(?:\s+(?<version>\d+(?:\.\d+)?))?"
        + @"|(?<resolution>\d+(?:[.,]\d{3})*)\s*dpi"
        + @"|(?<hours>\d+)[\s-]*(?:giờ|hours?|h)|(?<power>\d+)\s*W|(?<rating>IPX\d)"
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
                if (product.HasSpec("keyboardLayout", groups["discount"].Value + "%")
                    && !DiscountLabel().IsMatch(segment.AsSpan(0, claim.Index))
                    && !DiscountSuffix().IsMatch(segment.AsSpan(claim.Index + claim.Length - 1)))
                {
                    continue;
                }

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

            if (groups["hours"].Success && OtherTime().IsMatch(ClauseBreak().Split(segment[..claim.Index])[^1]))
            {
                continue;
            }

            var (key, value) = Normalize(groups, product);

            if (key == "maxPowerWatts" && product.Specs.ContainsKey("ports") && Port().IsMatch(segment)
                && Watts().Matches(product.Description ?? "").Any(match => match.Groups[1].Value == value))
            {
                continue;
            }

            if (key == "connectivity" && value == "USB"
                && (product.Specs.TryGetValue("ports", out var ports) && ports.Any(port => port.Contains("USB", StringComparison.Ordinal))
                    || product.NameEn.Contains("USB", StringComparison.Ordinal)))
            {
                continue;
            }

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

    private static (string Key, string Value) Normalize(GroupCollection groups, ChatCheckProduct product)
    {
        if (groups["jack"].Success)
        {
            return ("connectivity", "3.5mm");
        }

        if (groups["hours"].Success)
        {
            return ("batteryLifeHours", groups["hours"].Value);
        }

        if (groups["power"].Success)
        {
            return ("maxPowerWatts", groups["power"].Value);
        }

        if (groups["rating"].Success)
        {
            return ("waterResistance", groups["rating"].Value);
        }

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
            return ("batteryMah", Digits(groups["battery"].Value));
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
            var dpi = Digits(groups["resolution"].Value);
            return product.Specs.ContainsKey("maxDpi") ? ("maxDpi", dpi) : ("printResolution", dpi + " DPI");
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
