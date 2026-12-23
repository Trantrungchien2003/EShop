using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Tests.Domain.Products;

public class ProductStockTests
{
    [Fact]
    public void DeductAndRestoreUpdateOnlyStockAndNeverAllowNegative()
    {
        var product = new Product { Sku = "STK-01" };
        var now = DateTimeOffset.UtcNow;
        var opening = product.OpenStock(5, now);
        Assert.Null(opening.UserId);
        Assert.Throws<InvalidOperationException>(() => product.OpenStock(1, now));

        var deduction = product.DeductStock(3, 42, 7, now);
        Assert.Equal((-3, 2), (deduction.Quantity, deduction.StockAfter));
        Assert.Equal(42, deduction.OrderId);
        Assert.Equal(7, deduction.UserId);
        Assert.True(product.IsActive);

        Assert.Throws<InvalidOperationException>(() => product.DeductStock(3, 42, 7, now));
        Assert.Equal(2, product.Stock);
        Assert.Throws<ArgumentOutOfRangeException>(() => product.DeductStock(0, 42, 7, now));
        Assert.Throws<ArgumentOutOfRangeException>(() => product.DeductStock(-1, 42, 7, now));

        product.RestoreStock(3, 42, 7, now);
        Assert.Equal(5, product.Stock);
        Assert.True(product.IsActive);
        Assert.Throws<ArgumentOutOfRangeException>(() => product.RestoreStock(0, 42, 7, now));
        Assert.Throws<ArgumentOutOfRangeException>(() => product.RestoreStock(-2, 42, 7, now));
        Assert.Equal([5, -3, 3], product.StockMovements.Select(item => item.Quantity));
    }

    [Fact]
    public void OnlySuccessfulChangesCreateMovements()
    {
        var product = new Product { Sku = "STK-02" };
        var now = DateTimeOffset.UtcNow;
        Assert.Throws<ArgumentOutOfRangeException>(() => product.ReceiveStock(0, null, 3, now));
        Assert.Throws<ArgumentOutOfRangeException>(() => product.RemoveStock(-1, RemovalReason.Lost, null, 3, now));
        product.ReceiveStock(6, null, 3, now);
        Assert.Throws<InvalidOperationException>(() => product.RemoveStock(7, RemovalReason.Lost, null, 3, now));
        Assert.Throws<ArgumentException>(() => product.RemoveStock(1, RemovalReason.Other, " ", 3, now));
        product.RemoveStock(2, RemovalReason.Other, " Sample ", 3, now);
        product.CorrectStock(1, 3, now);
        product.CorrectStock(0, 3, now);
        product.TracksSerials = true;
        Assert.Null(product.CorrectStock(0, 3, now));
        Assert.Throws<InvalidOperationException>(() => product.CorrectStock(3, 3, now));

        Assert.Equal([6, -2, -3, -1], product.StockMovements.Select(item => item.Quantity));
        Assert.Equal([6, 4, 1, 0], product.StockMovements.Select(item => item.StockAfter));
        Assert.Equal(product.Stock, product.StockMovements.Sum(item => item.Quantity));
    }
}
