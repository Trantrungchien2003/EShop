namespace Shop.Application.Products;

/// <summary>A visible product card with stock and warranty terms for server-side cart and order processing.</summary>
public sealed record ProductCardWithStockDto(ProductCardDto Card, int Stock, int WarrantyMonths)
{
    public ProductPriceTierDto[] PriceTiers { get; init; } = [];

    [System.Text.Json.Serialization.JsonIgnore]
    public ProductResellerPriceDto[] ResellerPrices { get; init; } = [];
}
