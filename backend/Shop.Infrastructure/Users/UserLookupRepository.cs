using Microsoft.EntityFrameworkCore;
using Shop.Application.Users;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Users;

public class UserLookupRepository(ShopDbContext context, TimeProvider timeProvider) : IUserLookupRepository
{
    private static readonly string[] _leadAssigneeRoles = [RoleNames.Administrator, RoleNames.Sales];

    public async Task<IReadOnlyDictionary<int, string>> GetEmailsByIdsAsync(
        IReadOnlyCollection<int> userIds, CancellationToken cancellationToken)
    {
        var ids = userIds.Distinct().ToArray();
        if (ids.Length == 0)
        {
            return new Dictionary<int, string>();
        }

        return await context.Users
            .AsNoTracking()
            .Where(user => ids.Contains(user.Id) && user.Email != null)
            .ToDictionaryAsync(user => user.Id, user => user.Email!, cancellationToken);
    }

    public async Task<IReadOnlyList<StaffUserDto>> GetLeadAssigneesAsync(CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        return await QueryLeadAssignees(now)
            .Distinct()
            .OrderBy(user => user.Email)
            .ThenBy(user => user.Id)
            .Select(user => new StaffUserDto(user.Id, user.Email!))
            .ToListAsync(cancellationToken);
    }

    public Task<bool> IsValidLeadAssigneeAsync(int userId, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        return QueryLeadAssignees(now).AnyAsync(user => user.Id == userId, cancellationToken);
    }

    private IQueryable<User> QueryLeadAssignees(DateTimeOffset now) =>
        from user in context.Users.AsNoTracking()
        join userRole in context.UserRoles.AsNoTracking() on user.Id equals userRole.UserId
        join role in context.Roles.AsNoTracking() on userRole.RoleId equals role.Id
        where role.Name != null
            && _leadAssigneeRoles.Contains(role.Name)
            && user.Email != null
            && (!user.LockoutEnabled || user.LockoutEnd == null || user.LockoutEnd <= now)
        select user;
}
