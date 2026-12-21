using Shop.Application.ProductImports;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Tests.Application.ProductImports;

public class ProductImportColumnsTests
{
    [Fact]
    public void EverySpecHasAColumn() => Assert.Equal(SpecKeys.All.Order(), SpecHeaders.All.Keys.Order());

    [Fact]
    public void HeadersDifferWithoutAccentsToo()
    {
        var headers = ProductImportColumns.All.Select(column => SearchText.Normalize(column.Header)).ToList();

        Assert.Equal(headers.Count, headers.Distinct().Count());
    }
}
