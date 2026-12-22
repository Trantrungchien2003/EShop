using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

public sealed record AdminOrderSummaryDto(
    int Id,
    string Code,
    string CustomerName,
    string Phone,
    OrderStatus Status,
    PaymentMethod PaymentMethod,
    PaymentStatus PaymentStatus,
    CurrencyCode Currency,
    decimal Total,
    decimal AmountDue,
    int ItemCount,
    DateTimeOffset CreatedAt,
    int? LeadId);
