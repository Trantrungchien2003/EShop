namespace Shop.Application.Categories;

/// <summary>A visible category for the public site, with names and slugs in both languages.</summary>
public sealed record CatalogCategoryDto(int Id, CategoryText Vi, CategoryText En);
