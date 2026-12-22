using System.Data;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Wishlists;
using Shop.Domain.Wishlists;

namespace Shop.Infrastructure.Persistence.Repositories;

public class WishlistRepository(ShopDbContext context) : IWishlistRepository
{
    public Task<int[]> GetIdsAsync(int userId, CancellationToken cancellationToken) =>
        context.WishlistItems
            .Where(item => item.UserId == userId)
            .OrderByDescending(item => item.CreatedAt)
            .ThenByDescending(item => item.Id)
            .Select(item => item.ProductId)
            .ToArrayAsync(cancellationToken);

    public async Task<WishlistAddResult> TryAddAsync(
        WishlistItem item, int maxItems, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(item);
        await using var transaction = await context.Database.BeginTransactionAsync(
            IsolationLevel.RepeatableRead, cancellationToken);

        // Lock the user before the wishlist, in the same order as a cascading account deletion.
        if (!await context.Database.SqlQuery<int>(
            $"SELECT Id AS Value FROM Users WITH (UPDLOCK, ROWLOCK) WHERE Id = {item.UserId}")
            .AnyAsync(cancellationToken))
        {
            return WishlistAddResult.CustomerNotFound;
        }

        if (!await context.Products.AnyAsync(
            product => product.Id == item.ProductId && product.IsActive, cancellationToken))
        {
            return WishlistAddResult.ProductNotFound;
        }

        // Lock this customer's index range until the insert so two different products cannot take the last slot.
        var ids = await context.Database.SqlQuery<int>(
            $"SELECT ProductId AS Value FROM WishlistItems WITH (UPDLOCK, HOLDLOCK) WHERE UserId = {item.UserId}")
            .ToArrayAsync(cancellationToken);
        if (ids.Contains(item.ProductId))
        {
            return WishlistAddResult.Added;
        }

        if (ids.Length >= maxItems)
        {
            throw new WishlistFullException();
        }

        context.WishlistItems.Add(item);
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
        }
        catch (DuplicateValueException)
        {
            context.Entry(item).State = EntityState.Detached;
            return WishlistAddResult.Added;
        }

        await transaction.CommitAsync(cancellationToken);
        return WishlistAddResult.Added;
    }

    public Task RemoveAsync(int userId, int productId, CancellationToken cancellationToken) =>
        context.WishlistItems
            .Where(item => item.UserId == userId && item.ProductId == productId)
            .ExecuteDeleteAsync(cancellationToken);
}
