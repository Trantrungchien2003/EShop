using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Tests.Domain.Stock;

public class SerialTests
{
    [Theory]
    [InlineData(" ab.C_d/9-0 ", "AB.C_D/9-0")]
    [InlineData("0", "0")]
    [InlineData(null, null)]
    [InlineData("  ", null)]
    [InlineData("_A", null)]
    [InlineData("A B", null)]
    [InlineData("A\nB", null)]
    [InlineData("A#", null)]
    [InlineData("Á", null)]
    public void NormalizesOnlyValidNumbers(string? raw, string? expected) =>
        Assert.Equal(expected, Serial.Normalize(raw));

    [Fact]
    public void LengthIsCheckedAfterTrimming()
    {
        var longest = new string('A', 100);
        Assert.Equal(longest, Serial.Normalize($" {longest} "));
        Assert.Null(Serial.Normalize(longest + "B"));
    }

    [Fact]
    public void OnlyInStockSerialsCanBeAssignedOrRemoved()
    {
        var product = new Product { Sku = "A", TracksSerials = true };
        var now = DateTimeOffset.UtcNow;
        var receipt = product.ReceiveStock(1, null, 1, now);
        var removal = product.RemoveStock(1, RemovalReason.Lost, null, 1, now);
        Assert.Throws<ArgumentException>(() => Serial.Receive("-", receipt));
        Assert.Throws<InvalidOperationException>(() => Serial.Receive("SN", removal));
        var serial = Serial.Receive(" sn ", receipt);
        Assert.Same(receipt, serial.ReceiptMovement);
        Assert.Equal(("SN", SerialStatus.InStock, now), (serial.SerialNumber, serial.Status, serial.CreatedAt));
        Assert.Throws<InvalidOperationException>(serial.ReturnToStock);
        Assert.Throws<InvalidOperationException>(() => serial.Remove(receipt));

        var line = new OrderItem
        {
            Sku = product.Sku,
            ProductId = 1,
            ProductName = "Printer",
            Quantity = 1,
            UnitPrice = 1,
            OriginalUnitPrice = 1,
        };
        Assert.Throws<InvalidOperationException>(() => serial.Assign(line));
        line.ProductId = product.Id;
        serial.Assign(line);
        Assert.Equal(SerialStatus.Sold, serial.Status);
        Assert.Equal(line.Id, serial.OrderItemId);
        Assert.Throws<InvalidOperationException>(() => serial.Assign(line));
        Assert.Throws<InvalidOperationException>(() => serial.Remove(removal));

        serial.ReturnToStock();
        Assert.Null(serial.OrderItemId);
        Assert.Equal(SerialStatus.InStock, serial.Status);
        serial.Remove(removal);
        Assert.Equal(SerialStatus.Removed, serial.Status);
        Assert.Same(removal, serial.RemovalMovement);
        Assert.Throws<InvalidOperationException>(() => serial.Assign(line));
        Assert.Throws<InvalidOperationException>(serial.ReturnToStock);
        Assert.Throws<InvalidOperationException>(() => serial.Remove(removal));
    }
}
