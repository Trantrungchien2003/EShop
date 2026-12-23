namespace Shop.Application.Chats;

public sealed record ChatProductDetail(
    ChatProductResult Product,
    string Brand,
    string? Category,
    string Description,
    string Compatibility,
    IReadOnlyDictionary<string, string[]> Specs,
    Products.ProductPriceTierDto[] PriceTiers,
    int WarrantyMonths,
    IReadOnlyList<string> Documents);
