using Shop.Application.Common;
using Shop.Domain.Products;

namespace Shop.Application.Discounts;

public interface IDiscountRepository
{
    Task<PagedResult<DiscountDto>> SearchAsync(
        DiscountQuery query, DateTimeOffset now, CancellationToken cancellationToken);

    Task<DiscountDto?> GetAsync(int id, DateTimeOffset now, CancellationToken cancellationToken);

    /// <summary>
    /// The products with their prices, tracked so saving checks and renews their versions.
    /// </summary>
    Task<IReadOnlyList<Product>> FindProductsAsync(
        IReadOnlyCollection<int> ids, CancellationToken cancellationToken);

    /// <summary>
    /// The discount and its product (with prices), both tracked so saving checks and renews the product version.
    /// </summary>
    Task<(ProductDiscount Discount, Product Product)?> FindWithProductAsync(
        int id, CancellationToken cancellationToken);

    /// <summary>Products that already have a sale overlapping <paramref name="startAt"/>..<paramref name="endAt"/>.</summary>
    /// <param name="exceptDiscountId">The sale being edited, which does not overlap itself.</param>
    Task<HashSet<int>> FindOverlappingProductIdsAsync(
        IReadOnlyCollection<int> productIds,
        DateTimeOffset startAt,
        DateTimeOffset endAt,
        int? exceptDiscountId,
        CancellationToken cancellationToken);

    /// <summary>
    /// Marks the product as modified so SQL Server checks and renews its version when saving discounts.
    /// </summary>
    void TouchProduct(Product product);

    void Remove(ProductDiscount discount);

    /// <exception cref="OutdatedVersionException">A product changed after it was loaded.</exception>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
