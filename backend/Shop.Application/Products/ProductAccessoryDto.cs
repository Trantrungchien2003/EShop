namespace Shop.Application.Products;

/// <summary>An accessory linked to a product, as administrators manage it.</summary>
public sealed record ProductAccessoryDto(
    int Id,
    string Sku,
    string Name,
    string? ImageUrl,
    bool IsActive);
