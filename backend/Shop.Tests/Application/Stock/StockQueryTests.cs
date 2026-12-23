using Shop.Application.Stock;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Tests.Application.Stock;

public class StockQueryTests
{
    [Fact]
    public void LowStockFlagAndFilterFollowCurrentStockVisibilityAndLevel()
    {
        var product = new Product
        {
            Sku = "TEST",
            Translations = { new ProductTranslation { Language = Language.Vi, Name = "Máy in", Slug = "may-in" } },
        };
        var products = new[] { product }.AsQueryable();
        var all = new StockQuery().SelectItems(products);
        var alerts = new StockQuery { LowStock = true }.SelectItems(products);

        Check(false);
        product.LowStockLevel = 0;
        Check(true);
        product.ReceiveStock(2, null, 1, DateTimeOffset.UtcNow);
        Check(false);
        product.LowStockLevel = 2;
        Check(true);
        product.IsActive = false;
        Check(false);
        product.IsActive = true;
        product.LowStockLevel = null;
        Check(false);

        void Check(bool expected)
        {
            Assert.Equal(expected, Assert.Single(all).IsLowStock);
            Assert.Equal(expected, alerts.Any());
        }
    }
}
