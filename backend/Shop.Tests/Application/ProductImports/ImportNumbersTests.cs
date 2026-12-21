using System.Globalization;
using Shop.Application.ProductImports;
using Shop.Domain.Common;

namespace Shop.Tests.Application.ProductImports;

public class ImportNumbersTests
{
    [Theory]
    [InlineData("1290000", "1290000")]
    [InlineData("1.290.000", "1290000")]
    [InlineData("1,290,000", "1290000")]
    [InlineData("1.290.000 ₫", "1290000")]
    [InlineData("1.290.000đ", "1290000")]
    [InlineData("1290000 VND", "1290000")]
    [InlineData("1290000.00", "1290000")]
    [InlineData("1,290,000.00", "1290000")]
    [InlineData("1.290.000,0", "1290000")]
    [InlineData("52.500", "52500")]
    [InlineData("0", "0")]
    [InlineData("1290000.5", null)]
    [InlineData("1.290.00", null)]
    [InlineData("1.29E+06", null)]
    [InlineData("-5000", null)]
    [InlineData("liên hệ", null)]
    public void DongAmountsAreRead(string text, string? expected) =>
        Assert.Equal(ToDecimal(expected), ImportNumbers.ReadPrice(new(text), CurrencyCode.Vnd));

    [Theory]
    [InlineData("52", "52")]
    [InlineData("52.5", "52.5")]
    [InlineData("52,50", "52.5")]
    [InlineData("$52.50", "52.5")]
    [InlineData("1,290", "1290")]
    [InlineData("1,290.50", "1290.5")]
    [InlineData("1.290,50", "1290.5")]
    [InlineData("1.290", null)] // $1.29 or $1290?
    [InlineData("52.999", null)]
    [InlineData("-5", null)]
    public void DollarAmountsAreRead(string text, string? expected) =>
        Assert.Equal(ToDecimal(expected), ImportNumbers.ReadPrice(new(text), CurrencyCode.Usd));

    [Fact]
    public void NumbersFromExcelAreTakenAsTheyAre()
    {
        Assert.Equal(1.234m, ImportNumbers.ReadPrice(new("1.234", 1.234m), CurrencyCode.Vnd));
        Assert.Equal(20, ImportNumbers.ReadInteger(new("20", 20m)));
        Assert.Null(ImportNumbers.ReadInteger(new("2.5", 2.5m)));
        Assert.Null(ImportNumbers.ReadInteger(new("99999999999", 99_999_999_999m)));
    }

    private static decimal? ToDecimal(string? text) =>
        text is null ? null : decimal.Parse(text, CultureInfo.InvariantCulture);
}
