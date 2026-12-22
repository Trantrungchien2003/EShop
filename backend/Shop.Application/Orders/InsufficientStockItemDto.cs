namespace Shop.Application.Orders;

/// <summary>One product that lacked enough stock when confirming an order.</summary>
public sealed record InsufficientStockItemDto(
    int ProductId,
    string Sku,
    string Name,
    int Quantity,
    int Stock);
