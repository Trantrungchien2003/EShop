namespace Shop.Application.Stock;

public sealed record StockListDto(IReadOnlyList<StockItemDto> Items, int Total, int Page, int PageSize);
