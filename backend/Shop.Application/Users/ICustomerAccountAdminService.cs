using Shop.Application.Common;

namespace Shop.Application.Users;

public interface ICustomerAccountAdminService
{
    Task<PagedResult<CustomerAccountRow>> ListAsync(string? search, string? status, int page, int pageSize, CancellationToken ct);
    Task<CustomerAccountDetail?> GetAsync(int id, CancellationToken ct);
    Task<CustomerAccountDetail?> UpdateAsync(int id, EditCustomerRequest request, CancellationToken ct);
    Task<bool> SetLockAsync(int id, bool locked, CancellationToken ct);
    Task<bool> ResetLinkAsync(int id, ResetLinkRequest request, CancellationToken ct);
    Task<bool> DeleteAsync(int id, CancellationToken ct);
}
