using Microsoft.EntityFrameworkCore;
using Shop.Application.Stores;
using Shop.Domain.Stores;

namespace Shop.Infrastructure.Persistence.Repositories;

public class StoreSettingsRepository(ShopDbContext context) : IStoreSettingsRepository
{
    public Task<StoreSettings?> FindAsync(CancellationToken cancellationToken) =>
        context.StoreSettings
            .AsNoTracking()
            .SingleOrDefaultAsync(item => item.Id == StoreSettings.RowId, cancellationToken);

    public async Task<StoreSettings> GetOrCreateAsync(CancellationToken cancellationToken)
    {
        var settings = await context.StoreSettings
            .SingleOrDefaultAsync(item => item.Id == StoreSettings.RowId, cancellationToken);
        if (settings is null)
        {
            settings = new StoreSettings();
            context.StoreSettings.Add(settings);
        }

        return settings;
    }

    public Task SaveChangesAsync(CancellationToken cancellationToken) =>
        context.SaveChangesAsync(cancellationToken);
}
