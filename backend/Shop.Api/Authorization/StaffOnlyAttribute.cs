using Microsoft.AspNetCore.Authorization;
using Shop.Application.Users;

namespace Shop.Api.Authorization;

/// <summary>
/// Allows the given staff roles, or every staff role when none is given. Administrators are always allowed.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class StaffOnlyAttribute : AuthorizeAttribute
{
    public StaffOnlyAttribute(params string[] roles)
    {
        Roles = string.Join(',', roles.Length == 0 ? RoleNames.All : [RoleNames.Administrator, .. roles]);
    }
}
