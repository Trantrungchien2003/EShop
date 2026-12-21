using Shop.Domain.Products;

namespace Shop.Application.Discounts;

/// <summary>A row in the administrators' discount list. <paramref name="ProductName"/> is Vietnamese.</summary>
public sealed record DiscountDto(
    int Id,
    int ProductId,
    string Sku,
    string ProductName,
    string? ImageUrl,
    int Percent,
    DateTimeOffset StartAt,
    DateTimeOffset EndAt,
    DiscountStatus Status,
    decimal? PriceVnd,
    decimal? PriceUsd,
    decimal? SalePriceVnd,
    decimal? SalePriceUsd);
