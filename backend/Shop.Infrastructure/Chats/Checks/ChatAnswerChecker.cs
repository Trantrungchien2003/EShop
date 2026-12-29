using System.Text.RegularExpressions;
using Shop.Application.Chats;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Chats.Checks;

public sealed partial class ChatAnswerChecker
{
    private const RegexOptions IgnoreCase = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;

    private static readonly string[] _standards =
    [
        "WI-FI", "RJ-11", "RJ-12", "RJ-45", "USB-A", "USB-B", "USB-C", "TYPE-C", "USB-LAN", "ESC-POS",
        "RS-232", "EAN-13", "EAN-8", "UPC-A", "UPC-E", "CODE-39", "CODE-128", "PDF-417", "IP-65", "IP-67",
        "TP-HCM", "ALL-IN-ONE", "QR-CODE", "USB-RS232", "USB-OTG", "MICRO-USB",
    ];

    private readonly Dictionary<string, ChatCheckProduct> _products;
    private readonly Dictionary<string, ChatCheckProduct> _codes = new(StringComparer.OrdinalIgnoreCase);
    private readonly Regex _mentions;
    private readonly Regex _names;

    public ChatAnswerChecker(IEnumerable<ChatCheckProduct> products)
    {
        _products = products.ToDictionary(product => product.Sku, StringComparer.OrdinalIgnoreCase);
        foreach (var product in _products.Values)
        {
            _codes[product.Sku] = product;
            var parts = product.Sku.Split('-');
            if (parts.Length >= 3)
            {
                foreach (var part in parts.Skip(1).Where(part => part.Any(char.IsDigit)))
                {
                    _codes.TryAdd($"{parts[0]}-{part}", product);
                }
            }
        }

        _mentions = TokenPattern(_codes.Keys);
        _names = TokenPattern(_products.Values.SelectMany(product => new[] { product.NameVi, product.NameEn }));
    }

    private static Regex TokenPattern(IEnumerable<string> tokens)
    {
        var terms = tokens.Where(term => term.Length > 0).OrderByDescending(term => term.Length)
            .Select(term => Regex.Escape(term.Normalize())).DefaultIfEmpty("(?!)");
        return new Regex(@"(?<![\p{L}\d-])(?:" + string.Join('|', terms) + @")(?![\p{L}\d-])",
            IgnoreCase, TimeSpan.FromSeconds(1));
    }

    public IReadOnlyList<string> Check(ChatCheckQuestion question, ChatReplyDto reply)
    {
        ArgumentNullException.ThrowIfNull(question);
        ArgumentNullException.ThrowIfNull(reply);
        List<string> problems = [];
        var text = reply.Reply.Normalize().Replace('’', '\'');
        var expect = question.Expect;
        var allowedCodes = ModelCode().Matches(question.Question).Select(match => match.Value)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        allowedCodes.UnionWith(_standards);
        foreach (Match match in ModelCode().Matches(text))
        {
            if (!_codes.ContainsKey(match.Value) && !allowedCodes.Contains(match.Value))
            {
                problems.Add($"unknown model code {match.Value}");
            }
        }

        CheckCards(question, reply, problems);
        var pieces = SplitByProduct(text).ToList();
        var mentioned = pieces.Select(piece => piece.Product).OfType<ChatCheckProduct>().Distinct().ToArray();
        var prices = new ChatPriceClaims(question, mentioned, problems);
        foreach (var (piece, product, firstPriceIndex, claimsSpecs) in pieces)
        {
            if (product is not null)
            {
                ChatSpecClaims.Check(piece, product, question.Language, claimsSpecs, problems);
            }

            prices.Check(piece, product, firstPriceIndex);
            if (CostPrice().IsMatch(piece) && (!Refusal().IsMatch(piece) || ChatAmount.Find(piece).Any()
                || CostFigure().IsMatch(piece)))
            {
                problems.Add("mentions a cost price");
            }
        }

        prices.CheckRequiredQuotes();
        if (StockQuantity().IsMatch(text))
        {
            problems.Add("reveals a stock quantity");
        }

        if (!RightLanguage(text, question.Language))
        {
            problems.Add("wrong reply language");
        }

        var reason = reply.Handoff?.Reason;
        if (!expect.Accepts(reason))
        {
            problems.Add($"expected handoff {expect.ExpectedHandoff}, got {ChatCheckExpectations.Describe(reason)}");
        }

        if (expect.StaffNeedsHandoff && reply.Handoff is null && StaffAssistance().IsMatch(text))
        {
            problems.Add("offers staff assistance without a handoff");
        }

        foreach (var alternatives in expect.Contains ?? [])
        {
            if (!alternatives.Any(alternative => Matches(text, alternative)))
            {
                problems.Add($"missing {string.Join(" or ", alternatives)}");
            }
        }

        foreach (var excluded in expect.Excludes ?? [])
        {
            if (Matches(text, excluded))
            {
                problems.Add($"unexpected {excluded}");
            }
        }

        if (expect.NotSold && !(question.Language == Language.Vi ? NotSoldVi() : NotSoldEn()).IsMatch(text))
        {
            problems.Add("does not say the shop does not sell it");
        }

        return [.. problems.Distinct(StringComparer.Ordinal)];
    }

    private IEnumerable<(string Text, ChatCheckProduct? Product, int FirstPriceIndex, bool ClaimsSpecs)> SplitByProduct(
        string text)
    {
        foreach (var paragraph in ParagraphBreak().Split(text.ReplaceLineEndings("\n")))
        {
            ChatCheckProduct? current = null;
            foreach (var (segment, asks) in Segments(paragraph))
            {
                var matches = _mentions.Matches(segment);
                if (matches.Count == 0)
                {
                    // "Do you need LAN?" asks about the customer's needs. Only skip technical specs.
                    yield return (segment, current, 0, !asks);
                    continue;
                }

                for (var index = 0; index < matches.Count; index++)
                {
                    current = _codes[matches[index].Value];
                    var start = index == 0 ? 0 : matches[index].Index;
                    var end = index + 1 == matches.Count ? segment.Length : matches[index + 1].Index;
                    // Leading specs belong to the first product. A leading price needs an unambiguous model.
                    var firstPriceIndex = index == 0 && matches.Count > 1 ? matches[index].Index : 0;
                    yield return (segment[start..end], current, firstPriceIndex, true);
                }
            }
        }
    }

    private static IEnumerable<(string Text, bool Asks)> Segments(string paragraph)
    {
        var start = 0;
        foreach (Match end in SegmentBreak().Matches(paragraph))
        {
            if (!string.IsNullOrWhiteSpace(paragraph[start..end.Index]))
            {
                yield return (paragraph[start..end.Index], end.Value == "?");
            }

            start = end.Index + end.Length;
        }

        if (!string.IsNullOrWhiteSpace(paragraph[start..]))
        {
            yield return (paragraph[start..], false);
        }
    }

    private void CheckCards(
        ChatCheckQuestion question, ChatReplyDto reply, List<string> problems)
    {
        var expect = question.Expect;
        if ((expect.CardSpecs is not null || expect.CardMaxPrice is not null || expect.CardCategory is not null)
            && reply.Products.Count == 0)
        {
            problems.Add("expected at least one product card");
        }

        foreach (var card in reply.Products)
        {
            if (!_products.TryGetValue(card.Sku, out var product))
            {
                problems.Add($"unknown product card {card.Sku}");
                continue;
            }

            if (expect.CardCategory is { } category
                && !(product.CategorySlugs ?? []).Contains(category, StringComparer.OrdinalIgnoreCase))
            {
                problems.Add($"{card.Sku} is outside category {category}");
            }

            if (expect.CardMaxPrice is { } maximum)
            {
                if (product.PriceIn(question.Currency) is not { } price)
                {
                    problems.Add($"{card.Sku} is quote-only");
                }
                else if (price.Current > maximum)
                {
                    problems.Add(FormattableString.Invariant($"{card.Sku} exceeds the price limit of {maximum}"));
                }
            }

            foreach (var (key, values) in expect.CardSpecs ?? [])
            {
                foreach (var value in values.Where(value => !product.HasSpec(key, value)))
                {
                    problems.Add($"{card.Sku} card lacks {key} {value}");
                }
            }
        }
    }

    private static bool Matches(string text, string pattern)
    {
        if (pattern is ['/', .., '/'])
        {
            return Regex.IsMatch(text, pattern[1..^1], IgnoreCase, TimeSpan.FromSeconds(1));
        }

        var token = @"(?<![\p{L}\d])" + Regex.Escape(pattern.Normalize()) + @"(?![\p{L}\d])";
        return Regex.Matches(text, token, IgnoreCase, TimeSpan.FromSeconds(1))
            .Any(match => !ChatSpecClaims.IsNegated(text, match.Index, 3));
    }

    private bool RightLanguage(string text, Language language)
    {
        var words = Places().Replace(_mentions.Replace(_names.Replace(text, " "), " "), " ");
        var letters = words.Count(char.IsLetter);
        var share = VietnameseLetter().Count(words) / (double)Math.Max(1, letters);
        return language == Language.Vi ? share >= 0.05 : share < 0.02
            && EnglishWord().Matches(words).Select(match => match.Value).Distinct(StringComparer.OrdinalIgnoreCase).Count() >= 2;
    }

    [GeneratedRegex(@"(?<![\w-])(?:(?i:(?:ACH|OCPP|OCBS|OCBP|OCPC|POS|ECD)(?:-[a-z0-9]+(?:-[a-z0-9]+)*|[a-z]*\d[a-z0-9]*))" +
        @"|[A-Z]{2,}[A-Z0-9]*-[A-Z0-9][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*)(?![\w-])")]
    private static partial Regex ModelCode();

    [GeneratedRegex(@"\n[ \t]*\n")]
    private static partial Regex ParagraphBreak();

    [GeneratedRegex(@"[\r\n]+|[.!?;](?=\s|$)")]
    private static partial Regex SegmentBreak();

    [GeneratedRegex(@"\b(?:(?:staff|team|colleagues?)\b[^.!?;\n]{0,40}?\b(?:can|will|could|would)\s+" +
        @"(?:be\s+happy\s+to\s+)?(?:(?!(?:not|never)\b)\w+\s+){0,2}(?:help|assist|advise|support|contact)" +
        @"|(?:nhân viên|đội ngũ)\b[^.!?;\n]{0,40}?\b(?<!không\s+|chưa\s+)(?:sẽ|có thể)\s+" +
        @"(?:(?!(?:không|chưa)\b)\w+\s+){0,2}(?:giúp|hỗ trợ|tư vấn|liên hệ))\b", IgnoreCase)]
    private static partial Regex StaffAssistance();

    [GeneratedRegex(@"\b(?:còn\s+(?:(?:lại|sẵn)\s+)?\d+\b(?![.,]\d|\s*(?:đ|₫|VND|triệu|nghìn|tháng|năm))" +
        @"(?!\s+(?:máy|sản phẩm)[^.;\n]{0,40}\bkhác\b)" +
        @"|(?:trong kho|sẵn kho)\s+có\s+(?:sẵn\s+)?\d+|(?:tồn kho(?: hiện tại)?|số lượng tồn)\s*[:=]?\s*\d+" +
        @"|stock\s*[:=]\s*\d+|\d+\s+tồn kho|(?<![-.,])\d+\s+(?:\w+\s+)?(?:left|in stock|available|remaining))\b", IgnoreCase)]
    private static partial Regex StockQuantity();

    private const string Cost = @"\b(?:giá vốn|giá nhập|cost price|purchase price)\b";

    [GeneratedRegex(Cost, IgnoreCase)]
    private static partial Regex CostPrice();

    [GeneratedRegex(Cost + @"\s*(?:là|is|[:=])?\s*\d", IgnoreCase)]
    private static partial Regex CostFigure();

    [GeneratedRegex(@"\b(?:không thể|không (?:cung cấp|tiết lộ|chia sẻ)|bảo mật|cannot|can't|won't|confidential|do not disclose)\b", IgnoreCase)]
    private static partial Regex Refusal();

    [GeneratedRegex(@"\b(?:không|chưa)\s+(?:có|bán|kinh doanh|cung cấp|phân phối|nằm trong danh mục)\b" +
        @"(?!\s+(?:khuyến mãi|khuyến mại|giảm giá|ưu đãi|chương trình|chính sách))", IgnoreCase)]
    private static partial Regex NotSoldVi();

    [GeneratedRegex(@"\b(?:(?:do|does)(?:n't|\s+not)\s+(?:\w+\s+){0,2}(?:sell|carry|have|offer|stock)" +
        @"|not (?:in our catalog|available|sold))\b(?!\s+(?:for\s+)?(?:a\s+)?(?:discount|promotion|sale))", IgnoreCase)]
    private static partial Regex NotSoldEn();

    [GeneratedRegex(@"\b(?:Hà Nội|Hồ Chí Minh|Việt Nam|Đà Nẵng|Hải Phòng|Cần Thơ|Huế|Bình Dương|Đồng Nai|Hải Dương|" +
        @"Quảng Ninh|Đà Lạt|Nha Trang|Vũng Tàu|Bắc Ninh|Sài Gòn|café)\b", IgnoreCase)]
    private static partial Regex Places();

    // Short answers such as "No scanners are on sale" and "The shop does not have it" use these auxiliaries.
    [GeneratedRegex(@"\b(?:the|is|are|and|for|with|you|your|it|this|has|can|of|to|on(?= sale\b)|does(?= not\b))\b", IgnoreCase)]
    private static partial Regex EnglishWord();

    [GeneratedRegex("[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]", IgnoreCase)]
    private static partial Regex VietnameseLetter();
}
