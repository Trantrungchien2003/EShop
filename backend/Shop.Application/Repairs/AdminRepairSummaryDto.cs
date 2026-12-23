using Shop.Domain.Repairs;

namespace Shop.Application.Repairs;

public sealed record AdminRepairSummaryDto(
    int Id,
    string Code,
    RepairStatus Status,
    string CustomerName,
    string Phone,
    string? ProductName,
    string? ProductText,
    string? SerialNumber,
    bool? IsUnderWarranty,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);
