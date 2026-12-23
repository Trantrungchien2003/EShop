namespace Shop.Application.Products;

public sealed record ProductDescriptionFacts(
    string Sku, DraftNames Product, string Brand, DraftNames Category,
    bool IsQuoteOnly, int WarrantyMonths, Dictionary<string, string[]> Specs);
