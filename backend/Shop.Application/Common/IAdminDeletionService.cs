namespace Shop.Application.Common;

public interface IAdminDeletionService
{
    Task<bool> DeleteCategoryAsync(int id, CancellationToken ct);
    Task<bool> DeleteBrandAsync(int id, CancellationToken ct);
    Task<bool> DeleteProductAsync(int id, CancellationToken ct);
    Task<bool> DeleteLeadAsync(int id, CancellationToken ct);
}
