namespace Shop.Application.Brands;

public sealed record BrandDto(int Id, string Name, string Slug, bool IsActive, string? LogoUrl);
