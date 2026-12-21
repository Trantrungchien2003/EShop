using System.Globalization;
using Shop.Domain.Common;

namespace Shop.Tests.Domain.Common;

public class MoneyTests
{
    [Theory]
    [InlineData(CurrencyCode.Vnd, "1290000", true)]
    [InlineData(CurrencyCode.Vnd, "1290000.00", true)]
    [InlineData(CurrencyCode.Vnd, "1290000.5", false)]
    [InlineData(CurrencyCode.Usd, "52", true)]
    [InlineData(CurrencyCode.Usd, "52.99", true)]
    [InlineData(CurrencyCode.Usd, "52.999", false)]
    [InlineData(CurrencyCode.Usd, "0", false)]
    [InlineData(CurrencyCode.Vnd, "-1000", false)]
    [InlineData(CurrencyCode.Vnd, "100000000000", true)]
    [InlineData(CurrencyCode.Vnd, "100000000001", false)]
    public void PricesNeedNoRounding(CurrencyCode currency, string price, bool isValid) =>
        Assert.Equal(isValid, Money.IsValidPrice(currency, decimal.Parse(price, CultureInfo.InvariantCulture)));
}
