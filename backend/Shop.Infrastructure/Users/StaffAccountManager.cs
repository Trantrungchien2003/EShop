using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Shop.Application.Users;

namespace Shop.Infrastructure.Users;

/// <summary>Creates staff accounts from the command line, including the first administrator.</summary>
public class StaffAccountManager(UserManager<User> userManager)
{
    private const int PasswordLength = 20;

    // Without characters that look alike, such as l and 1.
    private const string PasswordCharacters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

    /// <summary>
    /// Creates the account, or resets the password, role and lockout of an existing staff account.
    /// </summary>
    /// <returns>The new password.</returns>
    public async Task<string> SetUpAsync(string email, string role)
    {
        if (!RoleNames.All.Contains(role))
        {
            throw new ArgumentException($"The role must be one of: {string.Join(", ", RoleNames.All)}.", nameof(role));
        }

        var password = RandomNumberGenerator.GetString(PasswordCharacters, PasswordLength);
        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            user = new User { UserName = email, Email = email, EmailConfirmed = true };
            ThrowIfFailed(await userManager.CreateAsync(user, password));
        }
        else
        {
            var roles = await userManager.GetRolesAsync(user);
            if (roles.Count == 0)
            {
                throw new InvalidOperationException("This email belongs to a customer account.");
            }

            var token = await userManager.GeneratePasswordResetTokenAsync(user);
            ThrowIfFailed(await userManager.ResetPasswordAsync(user, token, password));
            ThrowIfFailed(await userManager.RemoveFromRolesAsync(user, roles));
            ThrowIfFailed(await userManager.SetLockoutEndDateAsync(user, null));
        }

        ThrowIfFailed(await userManager.AddToRoleAsync(user, role));
        return password;
    }

    private static void ThrowIfFailed(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(string.Join(' ', result.Errors.Select(error => error.Description)));
        }
    }
}
