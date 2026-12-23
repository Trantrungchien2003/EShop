namespace Shop.Application.Stock;

public sealed record SerialAssignmentDto(int ItemId, IReadOnlyList<string> SerialNumbers, byte[] Version);
