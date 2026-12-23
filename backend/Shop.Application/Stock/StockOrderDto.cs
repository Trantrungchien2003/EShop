namespace Shop.Application.Stock;

public sealed record StockOrderDto(
    int OrderId, string Code, byte[] Version, DateTimeOffset CreatedAt, IReadOnlyList<StockOrderItemDto> Items);
