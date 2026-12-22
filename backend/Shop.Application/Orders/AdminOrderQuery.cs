using System.ComponentModel.DataAnnotations;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

/// <summary>Filters for the staff order list.</summary>
public sealed record AdminOrderQuery
{
    [MaxLength(100)]
    public string? Search { get; init; }

    [EnumDataType(typeof(OrderStatus))]
    public OrderStatus? Status { get; init; }

    [EnumDataType(typeof(PaymentStatus))]
    public PaymentStatus? PaymentStatus { get; init; }

    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
