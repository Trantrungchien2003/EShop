using Shop.Domain.Orders;

namespace Shop.Application.Orders;

public sealed record OrderHistoryEntryDto(OrderStatus Status, DateTimeOffset At);
