using Shop.Domain.Common;

namespace Shop.Domain.Products;

public static class SalePrice
{
    /// <summary>
    /// Rounds to the nearest 1,000 VND or 0.01 USD, midpoint away from zero.
    /// Returns the original price when rounding would make the product free or not cheaper.
    /// </summary>
    public static decimal Calculate(CurrencyCode currency, decimal price, int percent)
    {
        var discounted = price * (100 - percent) / 100m;
        var rounded = currency switch
        {
            CurrencyCode.Vnd => decimal.Round(discounted / 1_000m, 0, MidpointRounding.AwayFromZero) * 1_000m,
            CurrencyCode.Usd => decimal.Round(discounted, 2, MidpointRounding.AwayFromZero),
            _ => throw new ArgumentOutOfRangeException(nameof(currency), currency, null),
        };
        return rounded > 0 && rounded < price ? rounded : price;
    }
}
