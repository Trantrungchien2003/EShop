using Shop.Domain.Wishlists;

namespace Shop.Application.Wishlists;

public interface IWishlistRepository
{
    /// <summary>Most recent first, including products that have since been hidden.</summary>
    Task<int[]> GetIdsAsync(int userId, CancellationToken cancellationToken);

    /// <returns>
    /// <see cref="WishlistAddResult.CustomerNotFound"/> if the account was deleted,
    /// <see cref="WishlistAddResult.ProductNotFound"/> for a hidden or missing product,
    /// or <see cref="WishlistAddResult.Added"/> even if the item was already on the wishlist.
    /// </returns>
    /// <exception cref="WishlistFullException">Adding the product would exceed the limit.</exception>
    Task<WishlistAddResult> TryAddAsync(WishlistItem item, int maxItems, CancellationToken cancellationToken);

    Task RemoveAsync(int userId, int productId, CancellationToken cancellationToken);
}
