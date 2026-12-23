namespace Shop.Application.Products;

/// <summary>A product as administrators edit it.</summary>
/// <param name="Version">Send it back when saving, so that newer changes are not overwritten.</param>
public sealed record ProductDto(
    int Id,
    byte[] Version,
    string Sku,
    int CategoryId,
    int BrandId,
    int Stock,
    bool TracksSerials,
    int WarrantyMonths,
    bool IsQuoteOnly,
    bool IsActive,
    decimal? PriceVnd,
    decimal? PriceUsd,
    ProductPriceTierDto[] PriceTiers,
    ProductResellerPriceDto[] ResellerPrices,
    string? VideoUrl,
    IReadOnlyDictionary<string, string[]> Specs,
    ProductText Vi,
    ProductText En,
    IReadOnlyList<ProductImageDto> Images,
    IReadOnlyList<ProductDownloadDto> Downloads,
    IReadOnlyList<ProductAccessoryDto> Accessories);
