using System.Globalization;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Tests.Domain.Products;

public class SalePriceTests
{
    [Theory]
    [InlineData(CurrencyCode.Vnd, "1290000", 15, "1097000")]
    [InlineData(CurrencyCode.Vnd, "1000000", 33, "670000")]
    [InlineData(CurrencyCode.Usd, "52", 15, "44.20")]
    [InlineData(CurrencyCode.Usd, "9.99", 50, "5.00")]
    [InlineData(CurrencyCode.Vnd, "600", 10, "600")]
    [InlineData(CurrencyCode.Vnd, "400", 50, "400")]
    [InlineData(CurrencyCode.Usd, "0.01", 50, "0.01")]
    public void CalculatesRoundedSalePriceWithoutMakingProductsFreeOrDearer(
        CurrencyCode currency, string price, int percent, string expected) =>
        Assert.Equal(
            decimal.Parse(expected, CultureInfo.InvariantCulture),
            SalePrice.Calculate(currency, decimal.Parse(price, CultureInfo.InvariantCulture), percent));
}
