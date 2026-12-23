using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

/// <summary>One order in the signed-in customer's order history.</summary>
/// <param name="ProductNames">The names as ordered, in the order of the cart.</param>
public sealed record CustomerOrderSummaryDto(
    string Code,
    DateTimeOffset CreatedAt,
    OrderStatus Status,
    PaymentStatus PaymentStatus,
    CurrencyCode Currency,
    decimal Total,
    int Quantity,
    IReadOnlyList<string> ProductNames,
    string? DiscountCode,
    decimal DiscountAmount);
