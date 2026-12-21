using System.Text.RegularExpressions;
using Shop.Domain.Common;

namespace Shop.Tests.Domain.Common;

public class SlugTests
{
    [Theory]
    [InlineData("Máy in nhiệt 80mm", "may-in-nhiet-80mm")]
    [InlineData("  Đầu đọc -- mã vạch (USB)  ", "dau-doc-ma-vach-usb")]
    [InlineData("!!!", "")]
    public void SlugIsMadeFromAName(string text, string expected) => Assert.Equal(expected, Slug.Create(text));

    [Fact]
    public void LongNamesAreCut()
    {
        var slug = Slug.Create(string.Concat(Enumerable.Repeat("máy in ", 50)));

        Assert.InRange(slug.Length, 100, Slug.MaxLength);
        Assert.Matches(new Regex(Slug.Pattern), slug);
    }
}
