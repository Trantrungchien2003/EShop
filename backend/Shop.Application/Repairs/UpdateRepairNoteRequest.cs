namespace Shop.Application.Repairs;

public sealed record UpdateRepairNoteRequest(string? StaffNote, byte[]? Version);
