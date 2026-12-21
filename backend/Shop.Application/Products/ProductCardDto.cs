namespace Shop.Application.Products;

/// <summary>A product in a customer's list, in one language.</summary>
/// <param name="PriceVnd">Null, like <paramref name="PriceUsd"/>, when the product is quote-only.</param>
/// <param name="Sale">Null when no sale is running or when the product is quote-only.</param>
public sealed record ProductCardDto(
    int Id,
    string Sku,
    string Name,
    string Slug,
    string? ImageUrl,
    decimal? PriceVnd,
    decimal? PriceUsd,
    bool IsQuoteOnly,
    ProductSaleDto? Sale);
