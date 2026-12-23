using Shop.Domain.Repairs;

namespace Shop.Application.Repairs;

using System.ComponentModel.DataAnnotations;

public sealed record AdminRepairQuery
{
    [MaxLength(100)]
    public string? Search { get; init; }

    [EnumDataType(typeof(RepairStatus))]
    public RepairStatus? Status { get; init; }

    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
