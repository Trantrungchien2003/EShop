using System.Data;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Stock;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Domain.Stock;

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
                product.IsActive,
                product.TracksSerials))
            .ToListAsync(cancellationToken);
        return new(items, total, query.Page, query.PageSize);
    }

    public async Task<StockHistoryDto?> GetHistoryAsync(
        int productId, StockPageQuery query, CancellationToken cancellationToken)
    {
        // Every receipt and removal updates the product row. Keep its read lock until
        // the movements and available serials have both been read.
        await using var transaction = await context.Database.BeginTransactionAsync(
            IsolationLevel.RepeatableRead, cancellationToken);
        var product = await context.Products
            .Where(item => item.Id == productId)
            .Select(item => new StockProductDto(
                item.Id, item.Sku, item.Translations.Single(text => text.Language == Language.Vi).Name, item.Stock, item.TracksSerials))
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
                item.CreatedAt,
                context.Serials.Where(serial => serial.ReceiptMovementId == item.Id || serial.RemovalMovementId == item.Id)
                    .OrderBy(serial => serial.SerialNumber).Select(serial => serial.SerialNumber).ToList()))
            .ToListAsync(cancellationToken);
        var inStock = product.TracksSerials
            ? await context.Serials.Where(serial => serial.ProductId == productId && serial.Status == SerialStatus.InStock)
                .OrderBy(serial => serial.SerialNumber).Select(serial => serial.SerialNumber).ToListAsync(cancellationToken)
            : [];
        await transaction.CommitAsync(cancellationToken);
        return new(product, items, total, query.Page, query.PageSize, inStock);
    }

    public Task<Product?> FindForUpdateAsync(int productId, CancellationToken cancellationToken) =>
        context.Products.SingleOrDefaultAsync(product => product.Id == productId, cancellationToken);

    public Task<List<Serial>> FindSerialsAsync(string[] numbers, CancellationToken cancellationToken) =>
        // A whole order line can exceed SQL Server's parameter limit if each serial gets its own parameter.
        context.Serials.Where(serial => EF.Parameter(numbers).Contains(serial.SerialNumber))
            .OrderBy(serial => serial.SerialNumber).ToListAsync(cancellationToken);

    public void AddSerials(IEnumerable<Serial> serials) => context.Serials.AddRange(serials);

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
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            // Another receipt committed after the availability check. Read back only the conflicting numbers.
            var numbers = context.ChangeTracker.Entries<Serial>().Select(entry => entry.Entity.SerialNumber).ToArray();
            context.ChangeTracker.Clear();
            var taken = await FindSerialsAsync(numbers, cancellationToken);
            throw new SerialConflictException("serialsTaken", [.. taken.Select(serial => serial.SerialNumber)]);
        }
    }

    private static int Offset(StockPageQuery query, int total) =>
        (int)Math.Min((query.Page - 1L) * query.PageSize, total);
}
