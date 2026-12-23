using Shop.Application.Warranties;
using Shop.Domain.Stock;

namespace Shop.Application.Stock;

public sealed record SerialLookupDto(
    string SerialNumber, int ProductId, string Sku, string ProductName, SerialStatus Status,
    int? OrderId, string? OrderCode, DateTimeOffset ReceivedAt, WarrantyDto? Warranty);
