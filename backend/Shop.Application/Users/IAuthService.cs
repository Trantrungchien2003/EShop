namespace Shop.Application.Users;

/// <summary>Signs the user of the current HTTP request in and out.</summary>
public interface IAuthService
{
    /// <returns>
    /// Null when the email or password is wrong or the account is locked. The reason is deliberately not given,
    /// because it would reveal which emails have an account.
    /// </returns>
    Task<CurrentUserDto?> SignInAsync(SignInRequest request);

    Task SignOutAsync();

    /// <returns>Null when nobody is signed in.</returns>
    Task<CurrentUserDto?> GetCurrentUserAsync();

    /// <returns>False when the signed-in user no longer exists.</returns>
    Task<bool> ChangePasswordAsync(ChangePasswordRequest request);
}
