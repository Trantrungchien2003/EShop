using Shop.Domain.Products;

namespace Shop.Tests.Domain.Products;

public class ProductDiscountTests
{
    private static readonly DateTimeOffset _start = new(2026, 6, 1, 10, 0, 0, TimeSpan.Zero);

    private static readonly DateTimeOffset _end = new(2026, 6, 10, 10, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(-1, DiscountStatus.Upcoming)]
    [InlineData(0, DiscountStatus.Running)]
    [InlineData(1, DiscountStatus.Running)]
    public void StatusAtStartBoundary(int offsetSeconds, DiscountStatus expected)
    {
        var discount = new ProductDiscount { Percent = 15, StartAt = _start, EndAt = _end };

        Assert.Equal(expected, discount.StatusAt(_start.AddSeconds(offsetSeconds)));
    }

    [Theory]
    [InlineData(-1, DiscountStatus.Running)]
    [InlineData(0, DiscountStatus.Ended)]
    [InlineData(1, DiscountStatus.Ended)]
    public void StatusAtEndBoundary(int offsetSeconds, DiscountStatus expected)
    {
        var discount = new ProductDiscount { Percent = 15, StartAt = _start, EndAt = _end };

        Assert.Equal(expected, discount.StatusAt(_end.AddSeconds(offsetSeconds)));
    }
}
