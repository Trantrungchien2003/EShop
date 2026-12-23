namespace Shop.Domain.Stock;

public class StockMovement
{
    public const int MaxNoteLength = 500;

    internal StockMovement() { }

    public int Id { get; private set; }

    public int ProductId { get; internal init; }

    /// <summary>Positive for stock in, negative for stock out.</summary>
    public int Quantity { get; internal init; }

    public StockMovementKind Kind { get; internal init; }

    public RemovalReason? Reason { get; internal init; }

    public string? Note { get; internal init; }

    public int? OrderId { get; internal init; }

    public int? UserId { get; internal init; }

    public int StockAfter { get; internal init; }

    public DateTimeOffset CreatedAt { get; internal init; }
}
