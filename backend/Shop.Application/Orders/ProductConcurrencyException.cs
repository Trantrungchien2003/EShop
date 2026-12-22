namespace Shop.Application.Orders;

/// <summary>A product row version changed concurrently while updating order stock, so the operation should reload and retry.</summary>
public class ProductConcurrencyException : Exception
{
    public ProductConcurrencyException()
        : base("A product changed while updating order stock.")
    {
    }

    public ProductConcurrencyException(string message)
        : base(message)
    {
    }

    public ProductConcurrencyException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
