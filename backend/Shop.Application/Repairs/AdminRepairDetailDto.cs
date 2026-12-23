using Shop.Application.Warranties;
using Shop.Domain.Common;
using Shop.Domain.Repairs;

namespace Shop.Application.Repairs;

public sealed record AdminRepairDetailDto(
    int Id,
    string Code,
    byte[] Version,
    RepairStatus Status,
    Language Language,
    string CustomerName,
    string Phone,
    string? Email,
    string? SerialNumber,
    string? ProductText,
    string Problem,
    string? StaffNote,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    RepairProductDto? Product,
    WarrantyDto? Warranty,
    int? ChatNumber,
    IReadOnlyList<RepairStatus> AllowedStatuses,
    IReadOnlyList<AdminRepairLogDto> History);
