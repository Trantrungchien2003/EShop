namespace Shop.Application.Leads;

public sealed record LeadCountsDto(
    int New,
    int Contacted,
    int Converted,
    int Closed);
