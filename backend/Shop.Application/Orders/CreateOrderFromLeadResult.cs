namespace Shop.Application.Orders;

public sealed record CreateOrderFromLeadResult(CreatedOrderDto Order, bool Created);
