namespace Shop.Domain.Orders;

/// <summary>One entry in the history of an order: a status change, fee update, payment update or staff note.</summary>
public class OrderLog
{
    public int Id { get; private set; }

    public int OrderId { get; private set; }

    public OrderLogKind Kind { get; init; } = OrderLogKind.Status;

    /// <summary>The order status after this entry.</summary>
    public required OrderStatus Status { get; init; }

    /// <summary>The staff member. Empty when the customer or the system made the change.</summary>
    public int? UserId { get; init; }

    public string? Note { get; init; }

    public decimal? Amount { get; init; }

    public required DateTimeOffset CreatedAt { get; init; }
}
