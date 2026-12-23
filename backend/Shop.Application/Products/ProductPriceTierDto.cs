using System.Text.Json.Serialization;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Products;

public sealed record ProductPriceTierDto(
    [property: JsonRequired] CurrencyCode CurrencyCode, int MinQuantity, decimal Price)
{
    public static ProductPriceTierDto[] FromProduct(Product product) =>
        [.. product.PriceTiers.OrderBy(t => t.CurrencyCode).ThenBy(t => t.MinQuantity)
            .Select(t => new ProductPriceTierDto(t.CurrencyCode, t.MinQuantity, t.Price))];
}
