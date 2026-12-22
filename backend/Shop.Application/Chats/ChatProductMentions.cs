using Shop.Application.Products;

namespace Shop.Application.Chats;

public static class ChatProductMentions
{
    public static IReadOnlyList<ProductCardDto> SelectCards(string reply, IEnumerable<ProductCardDto> cards)
    {
        ArgumentNullException.ThrowIfNull(reply);
        var text = reply.Normalize();
        return [.. cards.Select(card => (Card: card, Position: Math.Min(
                FirstMention(text, card.Sku), FirstMention(text, card.Name.Normalize()))))
            .Where(item => item.Position != int.MaxValue)
            .OrderBy(item => item.Position)
            .Take(ChatService.MaxProductCards)
            .Select(item => item.Card)];
    }

    private static int FirstMention(string text, string term)
    {
        // Full names can also end in an SKU that is a prefix of another model.
        for (var start = 0; term.Length > 0 && start < text.Length;)
        {
            var index = text.IndexOf(term, start, StringComparison.OrdinalIgnoreCase);
            if (index < 0)
            {
                break;
            }

            var end = index + term.Length;
            if ((index == 0 || !IsTokenCharacter(text[index - 1]))
                && (end == text.Length || !IsTokenCharacter(text[end])))
            {
                return index;
            }

            start = index + 1;
        }

        return int.MaxValue;
    }

    private static bool IsTokenCharacter(char value) => char.IsLetterOrDigit(value) || value == '-';
}
