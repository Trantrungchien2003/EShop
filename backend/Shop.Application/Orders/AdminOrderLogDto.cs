using Shop.Domain.Orders;

namespace Shop.Application.Orders;

public sealed record AdminOrderLogDto(
    OrderLogKind Kind,
    OrderStatus Status,
    string? Note,
    decimal? Amount,
    string? UserEmail,
    DateTimeOffset At);
