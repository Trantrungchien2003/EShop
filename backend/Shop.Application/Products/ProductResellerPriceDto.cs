using System.Text.Json.Serialization;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Products;

public sealed record ProductResellerPriceDto(
    [property: JsonRequired] CurrencyCode CurrencyCode, int Level, decimal Price)
{
    public static ProductResellerPriceDto[] FromProduct(Product product) =>
        [.. product.ResellerPrices.OrderBy(t => t.Level).ThenBy(t => t.CurrencyCode)
            .Select(t => new ProductResellerPriceDto(t.CurrencyCode, t.Level, t.Price))];
}
