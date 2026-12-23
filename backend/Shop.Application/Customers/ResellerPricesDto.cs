namespace Shop.Application.Customers;

public sealed record ResellerPricesDto(int? Level, ResellerPriceItem[] Items);
