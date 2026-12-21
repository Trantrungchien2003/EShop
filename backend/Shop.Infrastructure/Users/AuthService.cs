using Microsoft.AspNetCore.Identity;
using Shop.Application.Users;

namespace Shop.Infrastructure.Users;

internal sealed class AuthService(SignInManager<User> signInManager) : IAuthService
{
    private readonly UserManager<User> _userManager = signInManager.UserManager;

    public async Task<CurrentUserDto?> SignInAsync(SignInRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user is null || await _userManager.IsLockedOutAsync(user))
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

    private async Task<CurrentUserDto> CreateDtoAsync(User user) =>
        new(user.Id, user.Email!, [.. await _userManager.GetRolesAsync(user)]);
}
