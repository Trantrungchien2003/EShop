namespace Shop.Domain.Leads;

public enum LeadStatus
{
    New,
    Contacted,

    /// <summary>Staff created an order from the request.</summary>
    Converted,
    Closed,
}
