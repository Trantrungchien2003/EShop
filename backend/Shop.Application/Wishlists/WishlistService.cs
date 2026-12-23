using Shop.Application.Products;
using Shop.Domain.Common;
using Shop.Domain.Wishlists;

namespace Shop.Application.Wishlists;

public class WishlistService(IWishlistRepository wishlists, ICatalogRepository catalog, TimeProvider timeProvider)
{
    public const int MaxItems = 100;

    public async Task<IReadOnlyList<ProductCardDto>> ListAsync(
        int userId, Language language, CancellationToken cancellationToken)
    {
        var ids = await GetIdsAsync(userId, cancellationToken);
        var cards = await catalog.GetCardsWithStockAsync(ids, language, null, cancellationToken);
        return [.. ids.Where(cards.ContainsKey).Select(id => cards[id].Card)];
    }

    public Task<int[]> GetIdsAsync(int userId, CancellationToken cancellationToken) =>
        wishlists.GetIdsAsync(userId, cancellationToken);

    public Task<WishlistAddResult> AddAsync(int userId, int productId, CancellationToken cancellationToken) =>
        wishlists.TryAddAsync(new WishlistItem(userId, productId, timeProvider.GetUtcNow()), MaxItems, cancellationToken);

    public Task RemoveAsync(int userId, int productId, CancellationToken cancellationToken) =>
        wishlists.RemoveAsync(userId, productId, cancellationToken);
}
