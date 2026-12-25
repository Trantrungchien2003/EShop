namespace Shop.Application.Products;

/// <summary>A brand choice in the filter panel with the number of matching products.</summary>
public sealed record BrandFilterOptionDto(int Id, string Name, int Count, string? LogoUrl);
