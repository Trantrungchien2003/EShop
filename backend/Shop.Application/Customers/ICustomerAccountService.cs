using Shop.Application.Common;
using Shop.Application.Users;

namespace Shop.Application.Customers;

/// <summary>
/// Customer accounts: registering, signing in and out, the profile, the password and deleting the account.
/// </summary>
public interface ICustomerAccountService
{
    Task<int?> GetCurrentResellerLevelAsync();

    Task<int?> GetResellerLevelAsync(int customerId);

    /// <summary>Creates the account and signs the customer in.</summary>
    /// <exception cref="DuplicateValueException">The email already has an account (<c>email</c>).</exception>
    /// <exception cref="InvalidValueException">A field breaks a rule.</exception>
    Task<CustomerDto> RegisterAsync(RegisterCustomerRequest request);

    /// <returns>
    /// Null when the email or password is wrong, the account is temporarily locked or it is a staff account. The
    /// reason is deliberately not given, because it would reveal which emails have an account.
    /// </returns>
    Task<CustomerDto?> SignInAsync(CustomerSignInRequest request);

    Task SignOutAsync();

    /// <returns>Null when no customer is signed in.</returns>
    Task<CustomerDto?> GetCurrentAsync();

    /// <returns>The account id of the signed-in customer, or null for a guest.</returns>
    Task<int?> GetCurrentIdAsync();

    /// <returns>Null when no customer is signed in.</returns>
    /// <exception cref="InvalidValueException">A field breaks a rule.</exception>
    Task<CustomerDto?> UpdateProfileAsync(UpdateCustomerProfileRequest request);

    /// <summary>Confirms a customer email without changing the current session. Repeated confirmations succeed.</summary>
    /// <exception cref="InvalidValueException">The link is invalid, expired or for a non-customer (<c>token</c>).</exception>
    Task ConfirmEmailAsync(ConfirmEmailRequest request);

    /// <summary>Queues another link if the signed-in customer's email is still unconfirmed.</summary>
    /// <returns>False when no customer is signed in.</returns>
    Task<bool> ResendEmailConfirmationAsync(ResendEmailConfirmationRequest request);

    /// <summary>Changes the password and ends the account's other sessions; this one stays.</summary>
    /// <returns>False when no customer is signed in.</returns>
    /// <exception cref="InvalidValueException">
    /// The current password is wrong (<c>currentPassword</c>) or the new one breaks a rule (<c>newPassword</c>).
    /// </exception>
    Task<bool> ChangePasswordAsync(ChangePasswordRequest request);

    /// <summary>
    /// Queues an email with a reset link when the email belongs to a customer account. The caller learns nothing
    /// about whether it does.
    /// </summary>
    Task RequestPasswordResetAsync(ForgotPasswordRequest request);

    /// <summary>Sets a new password from a reset link and ends every session of the account.</summary>
    /// <exception cref="InvalidValueException">
    /// The link is wrong, used or expired (<c>token</c>), or the password breaks a rule (<c>newPassword</c>).
    /// </exception>
    Task ResetPasswordAsync(ResetPasswordRequest request);

    /// <summary>Deletes the account and signs out. Its orders stay for the shop's records, no longer linked to it.</summary>
    /// <returns>False when no customer is signed in.</returns>
    /// <exception cref="InvalidValueException">The password is wrong (<c>password</c>).</exception>
    Task<bool> DeleteAsync(DeleteCustomerAccountRequest request);
}
