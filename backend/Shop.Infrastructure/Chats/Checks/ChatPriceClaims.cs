using System.Text.RegularExpressions;

namespace Shop.Infrastructure.Chats.Checks;

internal sealed partial class ChatPriceClaims(
    ChatCheckQuestion question, ChatCheckProduct[] mentioned, List<string> problems)
{
    private const RegexOptions Options = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;
    private readonly HashSet<string> _quoted = new(StringComparer.OrdinalIgnoreCase);
    private readonly HashSet<ChatAmount> _budgets = ChatAmount.Find(question.Question)
        .Select(item => item.Amount).ToHashSet();

    public void Check(string text, ChatCheckProduct? product, int firstPriceIndex)
    {
        foreach (var occurrence in ChatAmount.Find(text))
        {
            var amount = occurrence.Amount;
            var before = text[..occurrence.Index];
            var after = text[(occurrence.Index + occurrence.Length)..];
            if (_budgets.Contains(amount) && (Budget().IsMatch(before) || BudgetAfter().IsMatch(after)))
            {
                continue;
            }

            if (question.Expect.NoPrices)
            {
                problems.Add($"unexpected price {amount}");
            }

            if (amount.Currency != question.Currency)
            {
                if (occurrence.ExplicitCurrency)
                {
                    problems.Add($"price {amount} is in the wrong currency");
                }

                continue;
            }

            if (occurrence.Index < firstPriceIndex || product?.PriceIn(question.Currency) is not { } price)
            {
                problems.Add($"price {amount} matches no product in the answer");
                continue;
            }

            var original = Original().IsMatch(before) || OriginalAfter().IsMatch(after);
            var difference = Difference().IsMatch(before);
            var total = Total().IsMatch(before);
            var correct = difference ? IsDifference(price, amount.Value)
                : total ? IsTotal(price, amount.Value)
                : amount.Value == (original ? price.Original : price.Current);
            if (!correct)
            {
                problems.Add($"price {amount} does not match {product.Sku}");
            }
            else if (!original && !difference && !total)
            {
                _quoted.Add(product.Sku);
            }
        }
    }

    public void CheckRequiredQuotes()
    {
        foreach (var sku in question.Expect.QuotesPriceOf ?? [])
        {
            if (!_quoted.Contains(sku))
            {
                problems.Add($"missing current price for {sku}");
            }
        }
    }

    private bool IsDifference(ChatCheckProduct.Price price, decimal value) =>
        price.Original - price.Current == value || mentioned.Any(other =>
            other.PriceIn(question.Currency) is { } second && Math.Abs(price.Current - second.Current) == value);

    private bool IsTotal(ChatCheckProduct.Price price, decimal value) =>
        Quantity().Matches(question.Question).Any(match => int.TryParse(match.Value, out var count)
            && count > 1 && count * price.Current == value);

    private const string Separator = @"\s*(?:(?:là|is|of|khoảng|about|price|giá)\s*)?[:=*]*\s*$";

    [GeneratedRegex(@"\b(?:dưới|ngân sách|tối đa|under|budget|below|up to|less than)" + Separator, Options)]
    private static partial Regex Budget();

    [GeneratedRegex(@"^\s+(?:budget|tối đa)\b", Options)]
    private static partial Regex BudgetAfter();

    [GeneratedRegex(@"\b(?:giá gốc|trước đây|giá cũ|giá niêm yết|giảm(?: giá)? từ|original|was|regular|instead of|(?:reduced|down|discounted) from)" + Separator, Options)]
    private static partial Regex Original();

    [GeneratedRegex(@"^\s*\(\s*(?:giá gốc|trước đây|original|regular)(?: price)?\s*\)", Options)]
    private static partial Regex OriginalAfter();

    [GeneratedRegex(@"\b(?:chênh lệch|tiết kiệm|rẻ hơn|đắt hơn|save[sd]?|savings|difference|cheaper by)" + Separator, Options)]
    private static partial Regex Difference();

    [GeneratedRegex(@"\b(?:tạm tính|tổng(?: cộng| tiền)?|total|subtotal)" + Separator, Options)]
    private static partial Regex Total();

    [GeneratedRegex(@"(?<![\w.,-])\d+(?=\s+(?:máy|chiếc|bộ|sản phẩm|units?|pieces?|printers?|scanners?|POS-|OC\w+-))", Options)]
    private static partial Regex Quantity();
}
