namespace Shop.Application.Orders;

public sealed record MissingSerialsItemDto(int ItemId, string Sku, string Name, int Quantity, int Assigned);
