using System.ComponentModel.DataAnnotations;
using Shop.Domain.Stock;

namespace Shop.Application.Stock;

public sealed record ReceiveStockRequest(
    [Range(1, int.MaxValue)] int ProductId,
    [Range(1, 100_000)] int Quantity,
    [MaxLength(StockMovement.MaxNoteLength)] string? Note = null,
    string[]? SerialNumbers = null);
