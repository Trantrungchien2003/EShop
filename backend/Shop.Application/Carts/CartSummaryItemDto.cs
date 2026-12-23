using Shop.Application.Products;

namespace Shop.Application.Carts;

/// <summary>One priced and stock-checked line in a cart summary.</summary>
public sealed record CartSummaryItemDto(
    int ProductId,
    ProductCardDto? Product,
    int Quantity,
    CartItemStatus Status,
    int? MaxQuantity,
    decimal? UnitPrice,
    decimal? OriginalUnitPrice,
    decimal? LineTotal,
    decimal? LineSavings,
    decimal? CodeDiscount = null,
    int? TierMinQuantity = null, int? ResellerLevel = null);
