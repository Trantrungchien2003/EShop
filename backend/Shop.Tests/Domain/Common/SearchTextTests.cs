using Shop.Domain.Common;

namespace Shop.Tests.Domain.Common;

public class SearchTextTests
{
    [Theory]
    [InlineData("Máy in nhiệt", "may in nhiet")]
    [InlineData("Ngăn kéo ĐỰNG tiền", "ngan keo dung tien")]
    [InlineData("  Máy   quét\tmã vạch ", "may quet ma vach")]
    [InlineData("Xprinter XP-Q80", "xprinter xp-q80")]
    [InlineData("", "")]
    public void NormalizeRemovesAccentsAndCase(string text, string expected)
    {
        Assert.Equal(expected, SearchText.Normalize(text));
    }

    [Fact]
    public void NormalizeTreatsComposedAndDecomposedTextTheSame()
    {
        Assert.Equal(SearchText.Normalize("Ti\u1ec1n"), SearchText.Normalize("Tie\u0302\u0300n"));
    }
}
