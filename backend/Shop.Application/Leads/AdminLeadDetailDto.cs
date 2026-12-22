using Shop.Application.Users;
using Shop.Domain.Common;
using Shop.Domain.Leads;

namespace Shop.Application.Leads;

public sealed record AdminLeadDetailDto(
    int Id,
    byte[] Version,
    DateTimeOffset CreatedAt,
    DateTimeOffset ConsentAt,
    LeadSource Source,
    LeadStatus Status,
    Language Language,
    string Name,
    string? Phone,
    string? Email,
    string CountryCode,
    LeadProductDetailDto? Product,
    int? Quantity,
    string Message,
    string? StaffNote,
    StaffUserDto? AssignedTo,
    LeadOrderSummaryDto? Order);
