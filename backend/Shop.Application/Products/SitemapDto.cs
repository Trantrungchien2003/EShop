namespace Shop.Application.Products;

/// <summary>Visible category and product slugs in both languages for the site map.</summary>
public sealed record SitemapDto(
    IReadOnlyList<SitemapSlugDto> Categories,
    IReadOnlyList<SitemapSlugDto> Products);
