namespace Shop.Application.Orders;

public sealed record OrderCountsDto(
    int New,
    int Confirmed,
    int Shipping,
    int Completed,
    int Cancelled);
