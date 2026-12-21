namespace Shop.Application.Products;

/// <summary>The filter choices available for the current product list.</summary>
public sealed record CatalogFiltersDto(
    IReadOnlyList<BrandFilterOptionDto> Brands,
    IReadOnlyList<SpecFilterOptionDto> Connectivity,
    IReadOnlyList<SpecFilterOptionDto> PaperWidth,
    IReadOnlyList<SpecFilterOptionDto> BarcodeType);
