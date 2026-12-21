namespace Shop.Application.Common;

/// <summary>Someone else, or an order, changed the item after it was opened for editing. The API answers 412.</summary>
public class OutdatedVersionException : Exception
{
    public OutdatedVersionException()
        : this("The item was changed after it was opened. Reload it and try again.")
    {
    }

    public OutdatedVersionException(string message)
        : base(message)
    {
    }

    public OutdatedVersionException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
