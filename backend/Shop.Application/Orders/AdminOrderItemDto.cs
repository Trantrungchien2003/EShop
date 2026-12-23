namespace Shop.Application.Orders;

public sealed record AdminOrderItemDto(
    int ProductId,
    string Sku,
    string Name,
    string? ImageUrl,
    int Quantity,
    int WarrantyMonths,
    decimal OriginalUnitPrice,
    int DiscountPercent,
    decimal UnitPrice,
    decimal LineTotal,
    int Stock,
    int Id,
    bool TracksSerials,
    IReadOnlyList<string> SerialNumbers,
    decimal CodeDiscount,
    int? TierMinQuantity = null, int? ResellerLevel = null);
