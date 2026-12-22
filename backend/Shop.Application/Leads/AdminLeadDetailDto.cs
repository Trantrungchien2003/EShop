using Shop.Application.Users;
using Shop.Domain.Common;
using Shop.Domain.Leads;

namespace Shop.Application.Leads;

/// <param name="ChatNumber">The number of the AI conversation that handed the customer to staff, if any.</param>
public sealed record AdminLeadDetailDto(
    int Id,
    byte[] Version,
    DateTimeOffset CreatedAt,
    DateTimeOffset ConsentAt,
    LeadSource Source,
    int? ChatNumber,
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
