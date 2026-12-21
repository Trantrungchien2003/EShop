using Shop.Domain.Stores;

namespace Shop.Application.Stores;

public interface IStoreSettingsRepository
{
    Task<StoreSettings?> FindAsync(CancellationToken cancellationToken);

    /// <summary>Returns the single settings row tracked for update, creating it when missing.</summary>
    Task<StoreSettings> GetOrCreateAsync(CancellationToken cancellationToken);

    Task SaveChangesAsync(CancellationToken cancellationToken);
}
