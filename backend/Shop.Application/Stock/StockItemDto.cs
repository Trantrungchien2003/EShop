namespace Shop.Application.Stock;

public sealed record StockItemDto(
    int ProductId, string Sku, string Name, int Stock, bool IsActive, bool TracksSerials = false,
    int? LowStockLevel = null, bool IsLowStock = false);
