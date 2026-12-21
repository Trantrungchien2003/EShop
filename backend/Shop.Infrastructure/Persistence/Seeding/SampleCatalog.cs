namespace Shop.Infrastructure.Persistence.Seeding;

/// <summary>The content of SampleCatalog.json.</summary>
internal sealed record SampleCatalog(
    SampleCatalog.BrandData Brand,
    IReadOnlyList<SampleCatalog.CategoryData> Categories,
    IReadOnlyList<SampleCatalog.ProductData> Products)
{
    internal sealed record BrandData(string Name, string Slug);

    internal sealed record CategoryData(string Key, CategoryText Vi, CategoryText En);

    internal sealed record CategoryText(string Name, string Slug);

    /// <param name="PriceVnd">Empty for quote-only products.</param>
    /// <param name="PriceUsd">Empty for quote-only products.</param>
    internal sealed record ProductData(
        string Sku,
        string Category,
        bool IsQuoteOnly,
        int Stock,
        int WarrantyMonths,
        int ImageCount,
        Dictionary<string, string[]> Specs,
        ProductText Vi,
        ProductText En,
        decimal? PriceVnd = null,
        decimal? PriceUsd = null);

    internal sealed record ProductText(string Name, string Slug, string Description);
}
