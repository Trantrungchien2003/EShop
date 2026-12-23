namespace Shop.Application.Stock;

public sealed record StockOrderItemDto(
    int ItemId, int ProductId, string Sku, string Name, int Quantity, IReadOnlyList<string> SerialNumbers);
