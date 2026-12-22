using Shop.Application.Common;
using Shop.Domain.Leads;

namespace Shop.Application.Leads;

public interface ILeadRepository
{
    Task<bool> ExistsByRequestIdAsync(Guid requestId, CancellationToken cancellationToken);

    Task<bool> IsProductVisibleAsync(int productId, CancellationToken cancellationToken);

    /// <summary>Saves the lead, or detaches it and returns false when the request id already exists.</summary>
    Task<bool> TryAddAsync(Lead lead, CancellationToken cancellationToken);

    Task<PagedResult<AdminLeadSummaryDto>> SearchAsync(
        AdminLeadQuery query, CancellationToken cancellationToken);

    Task<LeadCountsDto> GetCountsAsync(CancellationToken cancellationToken);

    Task<AdminLeadDetailDto?> GetDetailAsync(int id, CancellationToken cancellationToken);

    /// <summary>Loads the tracked lead for update.</summary>
    Task<Lead?> FindForUpdateAsync(int id, CancellationToken cancellationToken);

    void RequireVersion(Lead lead, byte[] version);

    /// <exception cref="OutdatedVersionException">The lead changed after it was opened.</exception>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
