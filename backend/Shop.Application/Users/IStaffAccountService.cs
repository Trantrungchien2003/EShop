namespace Shop.Application.Users;

/// <summary>Manages staff accounts, roles, lockouts and password resets.</summary>
public interface IStaffAccountService
{
    Task<bool> ChangeEmailAsync(int id, ChangeStaffEmailRequest request, CancellationToken ct);

    Task<bool> DeleteAsync(int id, int currentUserId, CancellationToken ct);

    Task<IReadOnlyList<StaffAccountDto>> GetAllAsync(int currentUserId, CancellationToken cancellationToken);

    Task<CreatedStaffAccountDto> CreateAsync(
        CreateStaffAccountRequest request, CancellationToken cancellationToken);

    /// <returns>False when the account does not exist or has no staff role.</returns>
    Task<bool> ChangeRoleAsync(
        int id, ChangeStaffRoleRequest request, int currentUserId, CancellationToken cancellationToken);

    /// <returns>False when the account does not exist or has no staff role.</returns>
    Task<bool> LockAsync(int id, int currentUserId, CancellationToken cancellationToken);

    /// <returns>False when the account does not exist or has no staff role.</returns>
    Task<bool> UnlockAsync(int id, CancellationToken cancellationToken);

    /// <returns>Null when the account does not exist or has no staff role.</returns>
    Task<ResetPasswordDto?> ResetPasswordAsync(int id, CancellationToken cancellationToken);
}
