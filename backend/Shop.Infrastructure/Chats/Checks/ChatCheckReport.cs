using System.Globalization;
using System.Text;
using Shop.Application.Chats;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Chats.Checks;

internal sealed class ChatCheckReport
{
    private readonly StringBuilder _markdown = new("# Chat check\n");

    public void Append(
        ChatCheckQuestion question, ChatReplyDto? reply, ChatCheckProduct[] catalog, IReadOnlyList<string> problems)
    {
        var currency = question.Currency == CurrencyCode.Vnd ? "VND" : "USD";
        var language = question.Language == Language.Vi ? "vi" : "en";
        var actual = reply is null ? "unavailable" : ChatCheckExpectations.Describe(reply.Handoff?.Reason);
        _markdown.AppendLine()
            .AppendLine(CultureInfo.InvariantCulture, $"## {question.Id} — {question.Topic} ({language}, {currency})")
            .AppendLine()
            .AppendLine(question.Question)
            .AppendLine()
            .AppendLine(CultureInfo.InvariantCulture, $"- Expected handoff: {question.Expect.ExpectedHandoff}")
            .AppendLine(CultureInfo.InvariantCulture, $"- Actual handoff: {actual}");

        var cards = (reply?.Products ?? []).Select(card =>
        {
            var product = Array.Find(catalog, p => p.Sku.Equals(card.Sku, StringComparison.OrdinalIgnoreCase));
            var price = product?.PriceIn(question.Currency);
            var label = product is null ? "unknown" : price is null ? "quote-only"
                : new ChatAmount(question.Currency, price.Current).ToString();
            return $"{card.Sku} ({label})";
        });
        _markdown.AppendLine(CultureInfo.InvariantCulture, $"- Cards: {string.Join(", ", cards.DefaultIfEmpty("none"))}")
            .AppendLine(CultureInfo.InvariantCulture, $"- Problems: {string.Join("; ", problems.DefaultIfEmpty("none"))}")
            .AppendLine()
            .AppendLine("### Reply")
            .AppendLine()
            .Append("    ").AppendLine(reply?.Reply.ReplaceLineEndings("\n    ") ?? "(unavailable)");
    }

    public Task WriteAsync(string path) => File.WriteAllTextAsync(path, _markdown.ToString());
}
