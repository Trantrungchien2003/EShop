namespace Shop.Application.Products;

/// <summary>A row in the administrators' product list. Names are Vietnamese.</summary>
public sealed record ProductSummaryDto(
    int Id,
    string Sku,
    string Name,
    string CategoryName,
    string BrandName,
    string? ImageUrl,
    int Stock,
    decimal? PriceVnd,
    decimal? PriceUsd,
    bool IsQuoteOnly,
    bool IsActive);
