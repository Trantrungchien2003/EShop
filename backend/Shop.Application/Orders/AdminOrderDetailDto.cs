using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

public sealed record AdminOrderDetailDto(
    int Id,
    byte[] Version,
    string Code,
    OrderStatus Status,
    DateTimeOffset CreatedAt,
    Language Language,
    string CustomerName,
    string Phone,
    string? Email,
    string CountryCode,
    string Province,
    string Address,
    string? Note,
    CurrencyCode Currency,
    PaymentMethod PaymentMethod,
    PaymentStatus PaymentStatus,
    IReadOnlyList<AdminOrderItemDto> Items,
    decimal ItemsTotal,
    decimal? ShippingFee,
    decimal Total,
    decimal PaidAmount,
    decimal AmountDue,
    int? LeadId,
    IReadOnlyList<OrderStatus> AllowedStatuses,
    IReadOnlyList<AdminOrderLogDto> History,
    string? DiscountCode,
    decimal DiscountAmount);
