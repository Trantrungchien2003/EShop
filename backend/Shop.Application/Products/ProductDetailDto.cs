using Shop.Application.Categories;
using Shop.Application.Reviews;

namespace Shop.Application.Products;

/// <summary>A visible product as shown on its public page, with texts in both languages.</summary>
/// <param name="Category">Null when the product's category is hidden.</param>
/// <param name="PriceVnd">Null, like <paramref name="PriceUsd"/>, when the product is quote-only.</param>
/// <param name="Sale">Null when no sale is running or when the product is quote-only.</param>
/// <param name="YouTubeVideoId">11-character YouTube video ID, or null when the product has no video.</param>
public sealed record ProductDetailDto(
    int Id,
    string Sku,
    ProductText Vi,
    ProductText En,
    string Brand,
    string? BrandLogoUrl,
    CatalogCategoryDto? Category,
    IReadOnlyList<string> ImageUrls,
    IReadOnlyDictionary<string, string[]> Specs,
    int WarrantyMonths,
    bool InStock,
    bool IsQuoteOnly,
    decimal? PriceVnd,
    decimal? PriceUsd,
    ProductPriceTierDto[] PriceTiers,
    ProductSaleDto? Sale,
    string? YouTubeVideoId,
    IReadOnlyList<ProductDownloadDto> Downloads,
    ReviewSummary ReviewSummary);
