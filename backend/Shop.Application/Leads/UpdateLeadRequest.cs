using System.ComponentModel.DataAnnotations;
using Shop.Domain.Leads;

namespace Shop.Application.Leads;

public sealed record UpdateLeadRequest(
    [Required, EnumDataType(typeof(LeadStatus))] LeadStatus? Status,
    int? AssignedToId,
    [MaxLength(2000)] string? StaffNote,
    [Required] byte[]? Version);
