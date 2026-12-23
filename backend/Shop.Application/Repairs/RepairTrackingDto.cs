using Shop.Domain.Repairs;

namespace Shop.Application.Repairs;

public sealed record RepairTrackingDto(
    string Code,
    RepairStatus Status,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    string? ProductName,
    string? ProductText,
    string? SerialNumber,
    bool? IsUnderWarranty,
    IReadOnlyList<RepairTrackingEventDto> History);
