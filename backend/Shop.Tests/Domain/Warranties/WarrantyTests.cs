using Shop.Domain.Warranties;

namespace Shop.Tests.Domain.Warranties;

public class WarrantyTests
{
    [Theory]
    [InlineData(2026, 12, 23, 12, 2027, 12, 22)]
    [InlineData(2027, 1, 31, 1, 2027, 2, 27)]
    [InlineData(2028, 1, 31, 1, 2028, 2, 28)]
    [InlineData(2028, 2, 29, 12, 2029, 2, 27)]
    public void EndDateAddsMonthsBeforeSubtractingOneDay(
        int year, int month, int day, int months, int endYear, int endMonth, int endDay)
    {
        // AddMonths clamps January 31 to February 29 in a leap year, then we subtract one day.
        var warranty = new Warranty(1, 2, new DateOnly(year, month, day), months, DateTimeOffset.UnixEpoch);
        Assert.Equal(new DateOnly(endYear, endMonth, endDay), warranty.EndDate);
    }

    [Fact]
    public void CoverageIncludesBothDates()
    {
        var warranty = new Warranty(1, 2, new DateOnly(2026, 12, 23), 12, DateTimeOffset.UnixEpoch);
        Assert.False(warranty.IsCovered(warranty.StartDate.AddDays(-1)));
        Assert.True(warranty.IsCovered(warranty.StartDate));
        Assert.True(warranty.IsCovered(warranty.EndDate));
        Assert.False(warranty.IsCovered(warranty.EndDate.AddDays(1)));
    }
}
