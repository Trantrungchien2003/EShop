using Shop.Application.Common;
using Shop.Domain.Customers;

namespace Shop.Application.Customers;

public interface ICustomerRepository
{
    Task<PagedResult<CustomerContactDto>> SearchAsync(string search, string? phone, int page, int pageSize, CancellationToken ct);
    Task<CustomerProfileDto?> ProfileAsync(string? phone, string? email, CancellationToken ct);
    Task<IReadOnlyList<CustomerFollowUpDto>> FollowUpsAsync(DateOnly today, bool upcoming, CancellationToken ct);
    Task<CustomerNote?> FindAsync(int id, CancellationToken ct);
    Task<CustomerNoteDto> SaveAsync(CustomerNote note, CancellationToken ct);
    Task<bool> DeleteAsync(int id, CancellationToken ct);
}
