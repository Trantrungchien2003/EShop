namespace Shop.Application.Products;

/// <summary>A visible product card together with its stock count, for server-side cart and order checks.</summary>
public sealed record ProductCardWithStockDto(ProductCardDto Card, int Stock);
