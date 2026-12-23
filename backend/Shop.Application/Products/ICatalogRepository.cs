using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Domain.Common;

namespace Shop.Application.Products;

/// <summary>Reads what customers may see. Hidden products are never returned.</summary>
public interface ICatalogRepository
{
    Task<IReadOnlyList<ProductCardDto>> GetCardsBySkusAsync(string[] skus, Language language, CancellationToken cancellationToken);

    Task<PagedResult<ProductCardDto>> SearchAsync(CatalogQuery query, CancellationToken cancellationToken);

    Task<string?> GetSlugBySkuAsync(string sku, Language language, CancellationToken cancellationToken);

    Task<ProductDetailDto?> GetBySlugAsync(
        string slug, Language preferredLanguage, CancellationToken cancellationToken);

    Task<IReadOnlyList<ProductCompareDto>> GetForCompareAsync(
        IReadOnlyList<int> productIds, Language language, CancellationToken cancellationToken);

    /// <returns>Active accessories in display order, or null when the product is missing or hidden.</returns>
    Task<IReadOnlyList<ProductCardDto>?> GetAccessoriesAsync(
        int productId, Language language, CancellationToken cancellationToken);

    Task<CatalogFiltersDto> GetFiltersAsync(CatalogFiltersQuery query, CancellationToken cancellationToken);

    Task<IReadOnlyList<CatalogCategoryDto>> GetCategoriesAsync(CancellationToken cancellationToken);

    /// <summary>Reads visible products and their stock for the given ids in one query.</summary>
    Task<IReadOnlyDictionary<int, ProductCardWithStockDto>> GetCardsWithStockAsync(
        IReadOnlyCollection<int> productIds, Language language, int? resellerLevel, CancellationToken cancellationToken);

    /// <summary>The specs of the visible products among the given ids, by product id.</summary>
    Task<IReadOnlyDictionary<int, IReadOnlyDictionary<string, string[]>>> GetSpecsAsync(
        IReadOnlyCollection<int> productIds, CancellationToken cancellationToken);

    /// <summary>Visible products ordered by total pieces sold in non-cancelled orders over the last 90 days.</summary>
    Task<IReadOnlyList<ProductCardDto>> GetBestSellersAsync(
        Language language, int count, CancellationToken cancellationToken);

    /// <summary>At most 20 visible products matching the search term, with current prices, sales and stock.</summary>
    Task<IReadOnlyList<OrderProductOptionDto>> SearchOrderProductsAsync(
        string? search, Language language, CancellationToken cancellationToken);

    /// <summary>Slugs of visible categories and products in both languages for the site map.</summary>
    Task<SitemapDto> GetSitemapAsync(CancellationToken cancellationToken);
}
