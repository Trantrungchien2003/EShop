using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Repositories;

/// <summary>A product paired with the price a customer pays right now in one currency.</summary>
public sealed class PricedProduct
{
    public required Product Product { get; init; }

    public decimal? EffectivePrice { get; init; }
}
