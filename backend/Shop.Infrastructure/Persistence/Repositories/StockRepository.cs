using Microsoft.EntityFrameworkCore;
using Shop.Application.Stock;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Repositories;

public class StockRepository(ShopDbContext context) : IStockRepository
{
    public async Task<StockListDto> SearchAsync(StockQuery query, CancellationToken cancellationToken)
    {
        var products = context.Products.AsNoTracking();
        foreach (var word in SearchText.Normalize(query.Search ?? string.Empty)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            products = products.Where(product => product.Sku.Contains(word)
                || product.Translations.Any(text => text.SearchName.Contains(word)));
        }

        var total = await products.CountAsync(cancellationToken);
        var items = await products.OrderBy(product => product.Sku)
            .Skip(Offset(query, total))
            .Take(query.PageSize)
            .Select(product => new StockItemDto(
                product.Id,
                product.Sku,
                product.Translations.Single(text => text.Language == Language.Vi).Name,
                product.Stock,
                product.IsActive))
            .ToListAsync(cancellationToken);
        return new(items, total, query.Page, query.PageSize);
    }

    public async Task<StockHistoryDto?> GetHistoryAsync(
        int productId, StockPageQuery query, CancellationToken cancellationToken)
    {
        var product = await context.Products
            .Where(item => item.Id == productId)
            .Select(item => new StockProductDto(
                item.Id, item.Sku, item.Translations.Single(text => text.Language == Language.Vi).Name, item.Stock))
            .SingleOrDefaultAsync(cancellationToken);
        if (product is null)
        {
            return null;
        }

        var movements = context.StockMovements.Where(item => item.ProductId == productId);
        var total = await movements.CountAsync(cancellationToken);
        var items = await movements
            .OrderByDescending(item => item.CreatedAt).ThenByDescending(item => item.Id)
            .Skip(Offset(query, total))
            .Take(query.PageSize)
            .Select(item => new StockMovementDto(
                item.Id,
                item.Quantity,
                item.Kind,
                item.Reason,
                item.Note,
                context.Orders.Where(order => order.Id == item.OrderId).Select(order => order.Code).FirstOrDefault(),
                context.Users.Where(user => user.Id == item.UserId).Select(user => user.Email).FirstOrDefault(),
                item.StockAfter,
                item.CreatedAt))
            .ToListAsync(cancellationToken);
        return new(product, items, total, query.Page, query.PageSize);
    }

    public Task<Product?> FindForUpdateAsync(int productId, CancellationToken cancellationToken) =>
        context.Products.SingleOrDefaultAsync(product => product.Id == productId, cancellationToken);

    public async Task<bool> TrySaveAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            context.ChangeTracker.Clear();
            return false;
        }
    }

    private static int Offset(StockPageQuery query, int total) =>
        (int)Math.Min((query.Page - 1L) * query.PageSize, total);
}
