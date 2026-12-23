namespace Shop.Application.Stock;

public sealed record StockOrderListDto(IReadOnlyList<StockOrderDto> Items, int Total, int Page, int PageSize);
