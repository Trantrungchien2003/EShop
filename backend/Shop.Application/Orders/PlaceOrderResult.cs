namespace Shop.Application.Orders;

/// <summary>The order returned after a checkout attempt, and whether this call created it.</summary>
public sealed record PlaceOrderResult(OrderTrackingDto Order, bool Created);
