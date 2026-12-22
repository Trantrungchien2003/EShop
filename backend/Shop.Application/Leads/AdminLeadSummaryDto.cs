using Shop.Application.Users;
using Shop.Domain.Leads;

namespace Shop.Application.Leads;

public sealed record AdminLeadSummaryDto(
    int Id,
    DateTimeOffset CreatedAt,
    LeadSource Source,
    LeadStatus Status,
    string Name,
    string? Phone,
    string? Email,
    string CountryCode,
    LeadProductSummaryDto? Product,
    int? Quantity,
    StaffUserDto? AssignedTo,
    int? OrderId);
