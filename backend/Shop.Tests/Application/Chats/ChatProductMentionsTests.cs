using System.Text;
using Shop.Application.Chats;
using Shop.Application.Products;

namespace Shop.Tests.Application.Chats;

public class ChatProductMentionsTests
{
    [Fact]
    public void UsesWholeCodesAndNormalizedNamesInFirstMentionOrder()
    {
        var cards = new[] { Card("OCBS-W28"), Card("OCBS-W289"), Card("OCBS-W289C"), Card("ABC") };
        var text = "OCBS-W289C, MÁY QUÉT ĐỎ, ocbs-w289, OCBS-W289C".Normalize(NormalizationForm.FormD);
        var selected = ChatProductMentions.SelectCards(text, cards);
        Assert.Equal(["OCBS-W289C", "ABC", "OCBS-W289"], selected.Select(card => card.Sku));
        Assert.Empty(ChatProductMentions.SelectCards("XOCBS-W289 OCBS-W28-9 OCBS-W289A 2ABC ABC-1", cards));
    }

    [Fact]
    public void LimitsCardsAfterSortingAllMatches()
    {
        var cards = Enumerable.Range(1, 6).Select(number => Card($"A-{number}"));
        var selected = ChatProductMentions.SelectCards("A-6 A-3 A-4 A-2 A-5", cards);
        Assert.Equal(["A-6", "A-3", "A-4", "A-2"], selected.Select(card => card.Sku));
    }

    private static ProductCardDto Card(string sku) =>
        new(1, sku, sku == "ABC" ? "Máy quét đỏ" : $"Máy {sku}", sku, null, null, null, false, null);
}
