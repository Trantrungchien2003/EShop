namespace Shop.Application.Leads;

/// <summary>A lead already has a non-cancelled order. The API answers 409 with reason "alreadyConverted".</summary>
public class LeadAlreadyConvertedException : Exception
{
    public LeadAlreadyConvertedException()
        : base("This lead already has an active order.")
    {
    }

    public LeadAlreadyConvertedException(string message)
        : base(message)
    {
    }

    public LeadAlreadyConvertedException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
