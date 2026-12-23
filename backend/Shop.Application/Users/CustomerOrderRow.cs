using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Users;

public sealed record CustomerOrderRow(int Id, string Code, DateTimeOffset CreatedAt, OrderStatus Status, decimal Total, CurrencyCode Currency);
