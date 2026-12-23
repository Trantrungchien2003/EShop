using System.Data;
using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Users;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Users;

internal sealed class StaffAccountService(
    ShopDbContext context,
    UserManager<User> userManager,
    TimeProvider timeProvider) : IStaffAccountService
{
    private const int AdminLockoutYears = 100;

    private static readonly string[] _staffRoles = [RoleNames.Administrator, RoleNames.Sales, RoleNames.Warehouse];

    public async Task<IReadOnlyList<StaffAccountDto>> GetAllAsync(
        int currentUserId, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var rows = await (
            from user in context.Users.AsNoTracking()
            join userRole in context.UserRoles.AsNoTracking() on user.Id equals userRole.UserId
            join role in context.Roles.AsNoTracking() on userRole.RoleId equals role.Id
            where role.Name != null && _staffRoles.Contains(role.Name) && user.Email != null
            orderby user.Email, user.Id
            select new
            {
                user.Id,
                Email = user.Email!,
                Role = role.Name!,
                user.LockoutEnabled,
                user.LockoutEnd,
            }).ToListAsync(cancellationToken);

        return [.. rows
            .GroupBy(row => row.Id)
            .Select(group =>
            {
                var first = group.First();
                var role = RoleNames.All.First(candidate => group.Any(item => item.Role == candidate));
                var isLocked = first.LockoutEnabled && first.LockoutEnd is { } lockoutEnd && lockoutEnd > now;
                return new StaffAccountDto(
                    first.Id,
                    first.Email,
                    role,
                    isLocked,
                    isLocked ? first.LockoutEnd : null,
                    first.Id == currentUserId);
            })
            .OrderBy(item => item.Email, StringComparer.OrdinalIgnoreCase)
            .ThenBy(item => item.Id)];
    }

    public async Task<CreatedStaffAccountDto> CreateAsync(
        CreateStaffAccountRequest request, CancellationToken cancellationToken)
    {
        ValidateRole(request.Role);

        var email = request.Email.Trim();
        if (await userManager.FindByEmailAsync(email) is not null)
        {
            throw new DuplicateValueException(["email"]);
        }

        var password = StaffPasswordGenerator.Generate();
        var user = new User
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            LockoutEnabled = true,
        };

        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var createResult = await userManager.CreateAsync(user, password);
        if (!createResult.Succeeded)
        {
            ThrowForAccountFailure(createResult);
        }

        ThrowIfFailed(await userManager.AddToRoleAsync(user, request.Role));
        await transaction.CommitAsync(cancellationToken);

        return new CreatedStaffAccountDto(user.Id, user.Email!, password);
    }

    public async Task<bool> ChangeEmailAsync(int id, ChangeStaffEmailRequest request, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        if (await FindStaffUserAsync(id) is not { } found) return false;
        var email = request.Email.Trim();
        if (await userManager.FindByEmailAsync(email) is { } other && other.Id != id)
            throw new DuplicateValueException(["email"]);

        // One Identity save normalizes both fields and revokes the old sessions atomically.
        found.User.Email = email;
        found.User.UserName = email;
        try
        {
            var result = await userManager.UpdateSecurityStampAsync(found.User);
            if (!result.Succeeded) ThrowForAccountFailure(result);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            throw new DuplicateValueException(["email"]);
        }
        return true;
    }

    public async Task<bool> DeleteAsync(int id, int currentUserId, CancellationToken ct)
    {
        if (id == currentUserId) throw new DeleteConflictException("self");
        await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        if (await FindStaffUserAsync(id) is not { } found) return false;
        if (found.Roles.Contains(RoleNames.Administrator) && !await HasAnotherUnlockedAdministratorAsync(id, ct))
            throw new LastAdministratorException();
        try
        {
            ThrowIfFailed(await userManager.DeleteAsync(found.User));
            await transaction.CommitAsync(ct);
            return true;
        }
        catch (DbUpdateException exception) when (exception.InnerException is Microsoft.Data.SqlClient.SqlException { Number: 547 })
        {
            throw new DeleteConflictException("hasHistory", exception);
        }
    }

    public async Task<bool> ChangeRoleAsync(
        int id, ChangeStaffRoleRequest request, int currentUserId, CancellationToken cancellationToken)
    {
        ValidateRole(request.Role);

        var found = await FindStaffUserAsync(id);
        if (found is null)
        {
            return false;
        }

        // Serializable keeps two administrators from removing each other at the same moment:
        // one of them waits or fails, so an unlocked administrator always remains.
        await using var transaction = await context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);
        var (user, roles) = found.Value;
        if (roles.Contains(RoleNames.Administrator)
            && request.Role != RoleNames.Administrator
            && !await HasAnotherUnlockedAdministratorAsync(id, cancellationToken))
        {
            throw new LastAdministratorException();
        }

        if (id == currentUserId)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["role"] = ["You cannot change your own role."],
            });
        }

        string[] rolesToRemove = [.. roles.Where(role => role != request.Role)];
        if (rolesToRemove.Length > 0)
        {
            ThrowIfFailed(await userManager.RemoveFromRolesAsync(user, rolesToRemove));
        }

        if (!roles.Contains(request.Role))
        {
            ThrowIfFailed(await userManager.AddToRoleAsync(user, request.Role));
        }

        ThrowIfFailed(await userManager.UpdateSecurityStampAsync(user));
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> LockAsync(int id, int currentUserId, CancellationToken cancellationToken)
    {
        var found = await FindStaffUserAsync(id);
        if (found is null)
        {
            return false;
        }

        // Serializable keeps two administrators from removing each other at the same moment:
        // one of them waits or fails, so an unlocked administrator always remains.
        await using var transaction = await context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);
        var (user, roles) = found.Value;
        if (roles.Contains(RoleNames.Administrator)
            && !await HasAnotherUnlockedAdministratorAsync(id, cancellationToken))
        {
            throw new LastAdministratorException();
        }

        if (id == currentUserId)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["id"] = ["You cannot lock your own account."],
            });
        }

        if (!user.LockoutEnabled)
        {
            ThrowIfFailed(await userManager.SetLockoutEnabledAsync(user, true));
        }

        var lockoutEnd = timeProvider.GetUtcNow().AddYears(AdminLockoutYears);
        ThrowIfFailed(await userManager.SetLockoutEndDateAsync(user, lockoutEnd));
        ThrowIfFailed(await userManager.UpdateSecurityStampAsync(user));
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> UnlockAsync(int id, CancellationToken cancellationToken)
    {
        var found = await FindStaffUserAsync(id);
        if (found is null)
        {
            return false;
        }

        var (user, _) = found.Value;
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        ThrowIfFailed(await userManager.SetLockoutEndDateAsync(user, null));
        ThrowIfFailed(await userManager.ResetAccessFailedCountAsync(user));
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<ResetPasswordDto?> ResetPasswordAsync(int id, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var found = await FindStaffUserAsync(id);
        if (found is null)
        {
            return null;
        }

        var (user, _) = found.Value;
        var password = StaffPasswordGenerator.Generate();
        var token = await userManager.GeneratePasswordResetTokenAsync(user);
        ThrowIfFailed(await userManager.ResetPasswordAsync(user, token, password));
        return new ResetPasswordDto(password);
    }

    private async Task<(User User, IList<string> Roles)?> FindStaffUserAsync(int id)
    {
        var user = await userManager.FindByIdAsync(id.ToString(CultureInfo.InvariantCulture));
        if (user is null)
        {
            return null;
        }

        var roles = await userManager.GetRolesAsync(user);
        return roles.Any(role => _staffRoles.Contains(role)) ? (user, roles) : null;
    }

    private Task<bool> HasAnotherUnlockedAdministratorAsync(
        int excludedUserId, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        return (
            from user in context.Users.AsNoTracking()
            join userRole in context.UserRoles.AsNoTracking() on user.Id equals userRole.UserId
            join role in context.Roles.AsNoTracking() on userRole.RoleId equals role.Id
            where user.Id != excludedUserId
                && role.Name == RoleNames.Administrator
                && (!user.LockoutEnabled || user.LockoutEnd == null || user.LockoutEnd <= now)
            select user.Id).AnyAsync(cancellationToken);
    }

    private static void ValidateRole(string role)
    {
        if (!RoleNames.All.Contains(role))
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["role"] = [$"The role must be one of: {string.Join(", ", RoleNames.All)}."],
            });
        }
    }

    private static void ThrowForAccountFailure(IdentityResult result)
    {
        if (result.Errors.Any(error => error.Code is "DuplicateEmail" or "DuplicateUserName"))
        {
            throw new DuplicateValueException(["email"]);
        }

        if (result.Errors.Any(error => error.Code is "InvalidEmail" or "InvalidUserName"))
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["email"] = [.. result.Errors.Select(error => error.Description)],
            });
        }

        ThrowIfFailed(result);
    }

    private static void ThrowIfFailed(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(string.Join(' ', result.Errors.Select(error => error.Description)));
        }
    }
}
