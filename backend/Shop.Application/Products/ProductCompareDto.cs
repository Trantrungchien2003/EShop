namespace Shop.Application.Products;

public sealed record ProductCompareDto(
    int Id,
    string Sku,
    string Name,
    string Slug,
    string? ImageUrl,
    string Brand,
    int? CategoryId,
    string? CategoryName,
    decimal? PriceVnd,
    decimal? PriceUsd,
    bool IsQuoteOnly,
    ProductSaleDto? Sale,
    bool InStock,
    int WarrantyMonths,
    IReadOnlyDictionary<string, string[]> Specs);
