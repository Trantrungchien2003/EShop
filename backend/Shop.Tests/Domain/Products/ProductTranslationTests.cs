using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Tests.Domain.Products;

public class ProductTranslationTests
{
    [Fact]
    public void SearchNameFollowsName()
    {
        var translation = new ProductTranslation { Language = Language.Vi, Name = "Máy in", Slug = "may-in" };
        Assert.Equal("may in", translation.SearchName);

        translation.Name = "Đầu đọc thẻ";
        Assert.Equal("dau doc the", translation.SearchName);
    }
}
