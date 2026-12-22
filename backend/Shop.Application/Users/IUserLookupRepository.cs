namespace Shop.Application.Users;

/// <summary>Reads staff accounts from the Users table without depending on Identity in Application.</summary>
public interface IUserLookupRepository
{
    Task<IReadOnlyDictionary<int, string>> GetEmailsByIdsAsync(
        IReadOnlyCollection<int> userIds, CancellationToken cancellationToken);

    /// <summary>Accounts with the Sales or Administrator role that are not locked.</summary>
    Task<IReadOnlyList<StaffUserDto>> GetLeadAssigneesAsync(CancellationToken cancellationToken);

    Task<bool> IsValidLeadAssigneeAsync(int userId, CancellationToken cancellationToken);
}
