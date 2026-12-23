namespace Shop.Application.Stock;

public sealed record StockHistoryDto(
    StockProductDto Product, IReadOnlyList<StockMovementDto> Items, int Total, int Page, int PageSize,
    IReadOnlyList<string> InStockSerials);
