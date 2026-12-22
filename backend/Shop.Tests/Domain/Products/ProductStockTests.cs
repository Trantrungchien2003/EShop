using Shop.Domain.Products;

namespace Shop.Tests.Domain.Products;

public class ProductStockTests
{
    [Fact]
    public void DeductAndRestoreUpdateOnlyStockAndNeverAllowNegative()
    {
        var product = new Product { Sku = "STK-01", Stock = 5, IsActive = true };

        product.DeductStock(3);
        Assert.Equal(2, product.Stock);
        Assert.True(product.IsActive);

        Assert.Throws<InvalidOperationException>(() => product.DeductStock(3));
        Assert.Equal(2, product.Stock);

        Assert.Throws<ArgumentOutOfRangeException>(() => product.DeductStock(0));
        Assert.Throws<ArgumentOutOfRangeException>(() => product.DeductStock(-1));

        product.RestoreStock(4);
        Assert.Equal(6, product.Stock);
        Assert.True(product.IsActive);

        Assert.Throws<ArgumentOutOfRangeException>(() => product.RestoreStock(0));
        Assert.Throws<ArgumentOutOfRangeException>(() => product.RestoreStock(-2));
    }
}
