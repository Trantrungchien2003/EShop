namespace Shop.Application.Stock;

public sealed record StockProductDto(
    int ProductId, string Sku, string Name, int Stock, bool TracksSerials = false, int? LowStockLevel = null);
