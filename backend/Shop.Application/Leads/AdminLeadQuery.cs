using System.ComponentModel.DataAnnotations;
using Shop.Domain.Leads;

namespace Shop.Application.Leads;

/// <summary>Filters for the staff lead list.</summary>
public sealed record AdminLeadQuery
{
    [MaxLength(100)]
    public string? Search { get; init; }

    [EnumDataType(typeof(LeadStatus))]
    public LeadStatus? Status { get; init; }

    public int? AssignedToId { get; init; }

    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
