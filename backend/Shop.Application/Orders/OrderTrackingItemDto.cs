namespace Shop.Application.Orders;

public sealed record OrderTrackingItemDto(
    int ProductId,
    string Sku,
    string Name,
    int Quantity,
    decimal OriginalUnitPrice,
    int DiscountPercent,
    decimal UnitPrice,
    decimal LineTotal,
    decimal CodeDiscount,
    int? TierMinQuantity = null, int? ResellerLevel = null);
