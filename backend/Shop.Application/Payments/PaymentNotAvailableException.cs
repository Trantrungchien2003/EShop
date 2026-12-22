namespace Shop.Application.Payments;

/// <summary>
/// The order cannot be paid online now, for example because staff have not confirmed it yet.
/// The API answers 409 with reason "notPayable".
/// </summary>
public class PaymentNotAvailableException : Exception
{
    public PaymentNotAvailableException()
        : base("This order cannot be paid online now.")
    {
    }

    public PaymentNotAvailableException(string message)
        : base(message)
    {
    }

    public PaymentNotAvailableException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
