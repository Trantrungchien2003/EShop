using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;

namespace Shop.Infrastructure.Users;

/// <summary>
/// Checks the security stamp and lockout state on every request for staff cookies, so role changes,
/// lockouts and password changes end old sessions immediately.
/// </summary>
internal static class StaffSessionValidator
{
    public static async Task ValidatePrincipalAsync(CookieValidatePrincipalContext context)
    {
        var principal = context.Principal;
        if (principal is null)
        {
            return;
        }

        if (!RoleNames.All.Any(principal.IsInRole))
        {
            await SecurityStampValidator.ValidatePrincipalAsync(context);
            return;
        }

        var signInManager = context.HttpContext.RequestServices.GetRequiredService<SignInManager<User>>();
        var user = await signInManager.ValidateSecurityStampAsync(principal);
        if (user is null || await signInManager.UserManager.IsLockedOutAsync(user))
        {
            context.RejectPrincipal();
            await signInManager.SignOutAsync();
        }
    }
}
