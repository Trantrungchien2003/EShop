using Shop.Domain.Repairs;

namespace Shop.Application.Repairs;

public sealed record RepairTrackingEventDto(RepairStatus Status, DateTimeOffset CreatedAt);
