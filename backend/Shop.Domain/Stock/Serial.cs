using System.Text.RegularExpressions;
using Shop.Domain.Orders;
using Shop.Domain.Warranties;

namespace Shop.Domain.Stock;

public partial class Serial
{
    public const int MaxLength = 100;
    public const int MaxPerChange = 500;

    private Serial() { }

    public int Id { get; private set; }
    public int ProductId { get; private init; }
    public string SerialNumber { get; private init; } = null!;
    public SerialStatus Status { get; private set; }
    public int ReceiptMovementId { get; private set; }
    public StockMovement ReceiptMovement { get; private init; } = null!;
    public int? RemovalMovementId { get; private set; }
    public StockMovement? RemovalMovement { get; private set; }
    public int? OrderItemId { get; private set; }
    public Warranty? Warranty { get; private set; }
    public DateTimeOffset CreatedAt { get; private init; }
    public byte[] Version { get; private set; } = [];

    public static string? Normalize(string? value)
    {
        var number = value?.Trim().ToUpperInvariant();
        return number is { Length: > 0 and <= MaxLength } && Format().IsMatch(number) ? number : null;
    }

    [GeneratedRegex("^[A-Z0-9][A-Z0-9._/-]*$")]
    private static partial Regex Format();

    public static Serial Receive(string number, StockMovement receipt)
    {
        if (receipt.Kind != StockMovementKind.Receipt)
        {
            throw new InvalidOperationException("A serial requires a receipt.");
        }

        return new Serial
        {
            ProductId = receipt.ProductId,
            SerialNumber = Normalize(number) ?? throw new ArgumentException("Invalid serial number.", nameof(number)),
            Status = SerialStatus.InStock,
            ReceiptMovement = receipt,
            CreatedAt = receipt.CreatedAt,
        };
    }

    public void Remove(StockMovement removal)
    {
        if (Status != SerialStatus.InStock || removal.Kind != StockMovementKind.Removal || removal.ProductId != ProductId)
        {
            throw new InvalidOperationException("Only an in-stock serial of this product can be removed.");
        }

        RemovalMovement = removal;
        Status = SerialStatus.Removed;
    }

    public void Assign(OrderItem item)
    {
        if (Status != SerialStatus.InStock || item.ProductId != ProductId)
        {
            throw new InvalidOperationException("Only an in-stock serial of this product can be assigned.");
        }

        OrderItemId = item.Id;
        Status = SerialStatus.Sold;
    }

    public void StartWarranty(int months, DateOnly startDate, DateTimeOffset createdAt)
    {
        if (Status != SerialStatus.Sold || OrderItemId is not { } itemId || Warranty is not null)
        {
            throw new InvalidOperationException("Only a sold serial without a warranty can start one.");
        }

        Warranty = new Warranty(Id, itemId, startDate, months, createdAt);
    }

    public void ReturnToStock()
    {
        if (Status != SerialStatus.Sold)
        {
            throw new InvalidOperationException("Only an assigned serial can be returned.");
        }

        OrderItemId = null;
        Status = SerialStatus.InStock;
    }
}
