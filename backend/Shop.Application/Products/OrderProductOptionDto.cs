namespace Shop.Application.Products;

/// <summary>Visible product option returned to sales staff when building an order from a lead.</summary>
public sealed record OrderProductOptionDto(
    int Id,
    string Sku,
    string Name,
    bool IsQuoteOnly,
    decimal? PriceVnd,
    decimal? PriceUsd,
    decimal? SalePriceVnd,
    decimal? SalePriceUsd,
    int Stock);
