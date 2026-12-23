using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Customers;

public sealed record CustomerOrderDto(int Id, string Code, DateTimeOffset CreatedAt, OrderStatus Status, decimal Total, CurrencyCode Currency);
