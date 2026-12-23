using Shop.Domain.Repairs;

namespace Shop.Application.Repairs;

public sealed record AdminRepairLogDto(RepairStatus Status, string? Note, string? UserEmail, DateTimeOffset CreatedAt);
