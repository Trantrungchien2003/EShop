namespace Shop.Domain.Orders;

public enum OrderStatus
{
    New,
    Confirmed,
    Shipping,
    Completed,
    Cancelled,
}
