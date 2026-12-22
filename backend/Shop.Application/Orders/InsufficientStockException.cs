namespace Shop.Application.Orders;

/// <summary>Confirming an order failed because one or more products did not have enough stock. The API answers 409.</summary>
public class InsufficientStockException : Exception
{
    public InsufficientStockException()
        : this([])
    {
    }

    public InsufficientStockException(string message)
        : base(message)
    {
    }

    public InsufficientStockException(string message, Exception innerException)
        : base(message, innerException)
    {
    }

    public InsufficientStockException(IReadOnlyList<InsufficientStockItemDto> items)
        : base("One or more products do not have enough stock to confirm this order.")
    {
        Items = items;
    }

    public IReadOnlyList<InsufficientStockItemDto> Items { get; } = [];
}
