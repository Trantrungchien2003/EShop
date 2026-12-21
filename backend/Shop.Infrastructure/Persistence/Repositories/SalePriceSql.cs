using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Repositories;

/// <summary>
/// Computes the price a customer pays right now in SQL.
/// Must stay in sync with <see cref="SalePrice.Calculate"/>.
/// </summary>
public static class SalePriceSql
{
    public static IQueryable<PricedProduct> WithEffectivePrice(
        this IQueryable<Product> products, CurrencyCode currency, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(products);

        var basePrices = products.Select(product => new
        {
            Product = product,
            Price = product.IsQuoteOnly
                ? null
                : product.Prices
                    .Where(price => price.CurrencyCode == currency)
                    .Select(price => (decimal?)price.Price)
                    .FirstOrDefault(),
            Percent = product.IsQuoteOnly
                ? null
                : product.Discounts
                    .Where(discount => discount.StartAt <= now && discount.EndAt > now)
                    .OrderBy(discount => discount.Id)
                    .Select(discount => (int?)discount.Percent)
                    .FirstOrDefault(),
        });

        // EF translates Math.Round(decimal, n) to SQL ROUND, which rounds midpoints away from zero like SalePrice.
        var withRounded = currency switch
        {
            CurrencyCode.Vnd => basePrices.Select(row => new
            {
                row.Product,
                row.Price,
                Rounded = row.Price != null && row.Percent != null
                    ? (decimal?)(Math.Round(row.Price.Value * (100 - row.Percent.Value) / 100_000m, 0) * 1_000m)
                    : null,
            }),
            CurrencyCode.Usd => basePrices.Select(row => new
            {
                row.Product,
                row.Price,
                Rounded = row.Price != null && row.Percent != null
                    ? (decimal?)Math.Round(row.Price.Value * (100 - row.Percent.Value) / 100m, 2)
                    : null,
            }),
            _ => throw new ArgumentOutOfRangeException(nameof(currency), currency, null),
        };

        return withRounded.Select(row => new PricedProduct
        {
            Product = row.Product,
            EffectivePrice = row.Rounded > 0m && row.Rounded < row.Price ? row.Rounded : row.Price,
        });
    }
}
