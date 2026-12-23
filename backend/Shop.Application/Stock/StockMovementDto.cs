using Shop.Domain.Stock;

namespace Shop.Application.Stock;

public sealed record StockMovementDto(
    int Id,
    int Quantity,
    StockMovementKind Kind,
    RemovalReason? Reason,
    string? Note,
    string? OrderCode,
    string? UserEmail,
    int StockAfter,
    DateTimeOffset CreatedAt,
    IReadOnlyList<string> SerialNumbers);
