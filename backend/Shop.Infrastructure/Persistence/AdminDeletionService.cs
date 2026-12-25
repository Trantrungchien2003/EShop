using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Files;

namespace Shop.Infrastructure.Persistence;

internal sealed class AdminDeletionService(ShopDbContext context, IFileStorage storage) : IAdminDeletionService
{
    public Task<bool> DeleteCategoryAsync(int id, CancellationToken ct) =>
        DeleteAsync(context.Categories.Where(c => c.Id == id), "hasProducts", ct);

    public async Task<bool> DeleteBrandAsync(int id, CancellationToken ct)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var brand = context.Brands.Where(b => b.Id == id);
        var logo = await brand.Select(b => b.LogoPath).SingleOrDefaultAsync(ct);
        if (!await DeleteAsync(brand, "hasProducts", ct)) return false;
        await transaction.CommitAsync(ct);
        if (logo is not null) storage.Delete(logo);
        return true;
    }

    public Task<bool> DeleteLeadAsync(int id, CancellationToken ct) =>
        DeleteAsync(context.Leads.Where(l => l.Id == id), "hasOrder", ct);

    private static async Task<bool> DeleteAsync<T>(IQueryable<T> rows, string reason, CancellationToken ct) where T : class
    {
        try
        {
            return await rows.ExecuteDeleteAsync(ct) > 0;
        }
        catch (SqlException exception) when (exception.Number == 547)
        {
            throw new DeleteConflictException(reason, exception);
        }
    }

    public async Task<bool> DeleteProductAsync(int id, CancellationToken ct)
    {
        // Keep the file list stable until the product and its dependent rows have gone.
        await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var images = await context.ProductImages.Where(i => i.ProductId == id).Select(i => i.Url).ToListAsync(ct);
        var downloads = await context.Downloads.Where(d => d.ProductId == id).Select(d => d.Url).ToListAsync(ct);
        // Only the ProductId side cascades on SQL Server.
        await context.ProductAccessories.Where(a => a.AccessoryId == id).ExecuteDeleteAsync(ct);
        if (!await DeleteAsync(context.Products.Where(p => p.Id == id), "hasHistory", ct)) return false;
        await transaction.CommitAsync(ct);
        foreach (var url in images.Concat(downloads))
        {
            if (!url.StartsWith("/images/products/", StringComparison.Ordinal)) storage.Delete(url);
        }
        return true;
    }
}
