using System.Collections.Frozen;

namespace Shop.Application.Products;

public static class ProductSlugs
{
    /// <summary>Add every new literal route under api/products here so it cannot hide a product.</summary>
    public static IReadOnlyCollection<string> Reserved { get; } = FrozenSet.ToFrozenSet(
        ["compare", "best-sellers", "filters"], StringComparer.OrdinalIgnoreCase);
}
