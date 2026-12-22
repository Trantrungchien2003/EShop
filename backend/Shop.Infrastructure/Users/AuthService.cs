using Microsoft.AspNetCore.Identity;
using Shop.Application.Common;
using Shop.Application.Users;

namespace Shop.Infrastructure.Users;

internal sealed class AuthService(SignInManager<User> signInManager) : IAuthService
{
    private readonly UserManager<User> _userManager = signInManager.UserManager;

    public async Task<CurrentUserDto?> SignInAsync(SignInRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);

        // Customer accounts sign in on the shop, never here.
        if (user is null
            || (await _userManager.GetRolesAsync(user)).Count == 0
            || await _userManager.IsLockedOutAsync(user))
        {
            // Takes as long as checking a real password, so the response time does not reveal which emails exist.
            _userManager.PasswordHasher.HashPassword(new User(), request.Password);
            return null;
        }

        var result = await signInManager.PasswordSignInAsync(
            user, request.Password, isPersistent: false, lockoutOnFailure: true);
        return result.Succeeded ? await CreateDtoAsync(user) : null;
    }

    public Task SignOutAsync() => signInManager.SignOutAsync();

    public async Task<CurrentUserDto?> GetCurrentUserAsync()
    {
        var user = await _userManager.GetUserAsync(signInManager.Context.User);
        return user is null ? null : await CreateDtoAsync(user);
    }

    public async Task<bool> ChangePasswordAsync(ChangePasswordRequest request)
    {
        var user = await _userManager.GetUserAsync(signInManager.Context.User);
        if (user is null)
        {
            return false;
        }

        if (string.Equals(request.CurrentPassword, request.NewPassword, StringComparison.Ordinal))
        {
            var isCurrentValid = await _userManager.CheckPasswordAsync(user, request.CurrentPassword);
            throw new InvalidValueException(isCurrentValid
                ? new Dictionary<string, string[]> { ["newPassword"] = ["samePassword"] }
                : new Dictionary<string, string[]> { ["currentPassword"] = ["wrongPassword"] });
        }

        var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
        {
            throw new InvalidValueException(IdentityErrors.MapPasswordErrors(result, "newPassword"));
        }

        await signInManager.RefreshSignInAsync(user);
        return true;
    }

    private async Task<CurrentUserDto> CreateDtoAsync(User user) =>
        new(user.Id, user.Email!, [.. await _userManager.GetRolesAsync(user)]);
}
