namespace Shop.Application.Stock;

public sealed record StockChangeResult(int ProductId, int Stock, bool NotEnoughStock = false);
