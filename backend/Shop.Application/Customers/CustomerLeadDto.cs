using Shop.Domain.Leads;

namespace Shop.Application.Customers;

public sealed record CustomerLeadDto(int Id, DateTimeOffset CreatedAt, LeadStatus Status, LeadSource Source, string? ProductName);
