using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Domain.Common;

namespace Shop.Application.Products;

/// <summary>Reads what customers may see. Hidden products are never returned.</summary>
public interface ICatalogRepository
{
    Task<PagedResult<ProductCardDto>> SearchAsync(CatalogQuery query, CancellationToken cancellationToken);

    Task<ProductDetailDto?> GetBySlugAsync(
        string slug, Language preferredLanguage, CancellationToken cancellationToken);

    /// <returns>Active accessories in display order, or null when the product is missing or hidden.</returns>
    Task<IReadOnlyList<ProductCardDto>?> GetAccessoriesAsync(
        int productId, Language language, CancellationToken cancellationToken);

    Task<CatalogFiltersDto> GetFiltersAsync(CatalogFiltersQuery query, CancellationToken cancellationToken);

    Task<IReadOnlyList<CatalogCategoryDto>> GetCategoriesAsync(CancellationToken cancellationToken);

    /// <summary>Reads visible products and their stock for the given ids in one query.</summary>
    Task<IReadOnlyDictionary<int, ProductCardWithStockDto>> GetCardsWithStockAsync(
        IReadOnlyCollection<int> productIds, Language language, CancellationToken cancellationToken);
}
