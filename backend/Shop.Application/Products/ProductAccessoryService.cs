using Shop.Application.Common;
using Shop.Domain.Products;

namespace Shop.Application.Products;

/// <summary>
/// Manages the accessories linked to a product. Like images and downloads, changing them does not change its version.
/// </summary>
public class ProductAccessoryService(IProductRepository products)
{
    public const int MaxAccessories = 20;

    /// <returns>The updated accessory list in display order, or null when the product does not exist.</returns>
    /// <exception cref="InvalidValueException">The accessory list breaks a rule.</exception>
    /// <exception cref="OutdatedVersionException">Someone else changed the accessories at the same moment.</exception>
    public async Task<IReadOnlyList<ProductAccessoryDto>?> SetAsync(
        int productId, IReadOnlyList<int> accessoryIds, CancellationToken cancellationToken)
    {
        var product = await products.FindWithAccessoriesAsync(productId, cancellationToken);
        if (product is null)
        {
            return null;
        }

        if (accessoryIds.Count > MaxAccessories)
        {
            throw Invalid($"A product has at most {MaxAccessories} accessories.");
        }

        if (accessoryIds.Contains(productId))
        {
            throw Invalid("A product cannot be an accessory of itself.");
        }

        if (accessoryIds.Distinct().Count() != accessoryIds.Count)
        {
            throw Invalid("Duplicate accessories are not allowed.");
        }

        Dictionary<int, ProductAccessoryDto> foundById = accessoryIds.Count == 0
            ? []
            : await products.FindAccessoryDtosAsync(accessoryIds, cancellationToken);
        if (foundById.Count != accessoryIds.Count)
        {
            throw Invalid("One or more accessories do not exist.");
        }

        var existingById = product.Accessories.ToDictionary(item => item.AccessoryId);
        var wantedIds = accessoryIds.ToHashSet();

        foreach (var removed in product.Accessories.Where(item => !wantedIds.Contains(item.AccessoryId)).ToList())
        {
            product.Accessories.Remove(removed);
        }

        foreach (var (index, accessoryId) in accessoryIds.Index())
        {
            var sortOrder = index + 1;
            if (existingById.TryGetValue(accessoryId, out var kept))
            {
                kept.SortOrder = sortOrder;
            }
            else
            {
                product.Accessories.Add(new ProductAccessory
                {
                    ProductId = product.Id,
                    AccessoryId = accessoryId,
                    SortOrder = sortOrder,
                });
            }
        }

        await products.SaveAccessoryChangesAsync(cancellationToken);
        return [.. accessoryIds.Select(id => foundById[id])];
    }

    private static InvalidValueException Invalid(string message) =>
        new(new Dictionary<string, string[]> { ["accessoryIds"] = [message] });
}
