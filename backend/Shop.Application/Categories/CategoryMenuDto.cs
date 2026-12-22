using Shop.Application.Products;

namespace Shop.Application.Categories;

/// <summary>The filters and products for one visible category in the menu and on the home page.</summary>
public sealed record CategoryMenuDto(
    int CategoryId,
    int ProductCount,
    CatalogFiltersDto Filters,
    IReadOnlyList<ProductCardDto> NewestProducts,
    ProductCardDto? CheapestProduct);
