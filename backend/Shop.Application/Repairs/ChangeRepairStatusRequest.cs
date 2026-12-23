using Shop.Domain.Repairs;

namespace Shop.Application.Repairs;

public sealed record ChangeRepairStatusRequest(RepairStatus? Status, string? Note, byte[]? Version);
