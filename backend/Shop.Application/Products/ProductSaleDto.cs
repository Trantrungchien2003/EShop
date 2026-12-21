namespace Shop.Application.Products;

/// <summary>The sale running now for a product in a customer's list.</summary>
public sealed record ProductSaleDto(
    int Percent,
    DateTimeOffset EndAt,
    decimal PriceVnd,
    decimal PriceUsd);
