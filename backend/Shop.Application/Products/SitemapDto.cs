namespace Shop.Application.Products;

/// <summary>Public slugs in both languages for the site map.</summary>
public sealed record SitemapDto(
    IReadOnlyList<SitemapSlugDto> Categories,
    IReadOnlyList<SitemapSlugDto> Products,
    IReadOnlyList<SitemapSlugDto> Articles);
