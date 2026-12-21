using Shop.Application.Common;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Products;

public interface IProductRepository
{
    /// <summary>Hidden products included, the newest first.</summary>
    Task<PagedResult<ProductSummaryDto>> SearchAsync(ProductQuery query, CancellationToken cancellationToken);

    /// <summary>
    /// The product with its translations, prices, images and downloads. Changes to it are saved by
    /// <see cref="SaveChangesAsync"/>.
    /// </summary>
    Task<Product?> FindAsync(int id, CancellationToken cancellationToken);

    /// <summary>
    /// The products with these SKUs, with their translations and prices. Changes to them are saved by
    /// <see cref="SaveChangesAsync"/>.
    /// </summary>
    Task<IReadOnlyList<Product>> FindBySkusAsync(
        IReadOnlyCollection<string> skus, CancellationToken cancellationToken);

    /// <summary>The product that uses each slug, for checking many products at once.</summary>
    Task<Dictionary<(Language Language, string Slug), int>> GetSlugOwnersAsync(CancellationToken cancellationToken);

    /// <param name="exceptId">The product being edited, which may keep its own SKU.</param>
    Task<bool> IsSkuTakenAsync(string sku, int? exceptId, CancellationToken cancellationToken);

    /// <param name="exceptId">The product being edited, which may keep its own slug.</param>
    Task<bool> IsSlugTakenAsync(Language language, string slug, int? exceptId, CancellationToken cancellationToken);

    Task<bool> HasSaleEndingAfterAsync(int id, DateTimeOffset time, CancellationToken cancellationToken);

    /// <returns>Null when no product has a download at this address.</returns>
    Task<string?> FindDownloadFileNameAsync(string url, CancellationToken cancellationToken);

    void Add(Product product);

    /// <summary>
    /// Makes <see cref="SaveChangesAsync"/> fail when the product is no longer at this version, and gives it a new
    /// version even when only its texts or prices change.
    /// </summary>
    void RequireVersion(Product product, byte[] version);

    /// <exception cref="DuplicateValueException">Someone else saved the same value at the same moment.</exception>
    /// <exception cref="OutdatedVersionException">The product changed after it was opened.</exception>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
