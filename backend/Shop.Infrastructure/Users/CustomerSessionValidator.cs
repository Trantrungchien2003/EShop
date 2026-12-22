using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Customers;

namespace Shop.Infrastructure.Users;

/// <summary>
/// Checks customer cookies against the database on every request, so a changed or reset password and a deleted
/// account end the account's other sessions at once. A lockout after wrong passwords does not end sessions:
/// otherwise anyone could sign a customer out by guessing their password five times.
/// </summary>
internal static class CustomerSessionValidator
{
    public static async Task ValidatePrincipalAsync(CookieValidatePrincipalContext context)
    {
        if (context.Principal is null)
        {
            return;
        }

        var signInManager = context.HttpContext.RequestServices.GetRequiredService<SignInManager<User>>();
        if (await signInManager.ValidateSecurityStampAsync(context.Principal) is null)
        {
            context.RejectPrincipal();
            await context.HttpContext.SignOutAsync(CustomerAuthentication.Scheme);
        }
    }
}
