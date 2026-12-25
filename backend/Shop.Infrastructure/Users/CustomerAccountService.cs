using System.Globalization;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Application.Notifications;
using Shop.Application.Users;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Users;

/// <summary>
/// Customer accounts on ASP.NET Core Identity, signed in with the customer cookie. Staff accounts are refused
/// everywhere here, so the two kinds of account never mix.
/// </summary>
internal sealed class CustomerAccountService(
    SignInManager<User> signInManager,
    ShopDbContext context,
    INotificationScheduler notifications,
    TimeProvider timeProvider) : ICustomerAccountService
{
    /// <summary>How long the link in a password reset email works.</summary>
    public static readonly TimeSpan ResetLinkLifetime = TimeSpan.FromMinutes(60);

    public static readonly TimeSpan ConfirmationLinkLifetime = TimeSpan.FromHours(24);

    private readonly UserManager<User> _userManager = signInManager.UserManager;

    private HttpContext HttpContext => signInManager.Context;

    public async Task<CustomerDto> RegisterAsync(RegisterCustomerRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var errors = new Dictionary<string, string[]>();
        var fullName = CustomerFields.CleanFullName(request.FullName, errors);
        var email = CustomerFields.CleanEmail(request.Email, errors);
        var phone = CustomerFields.CleanPhone(request.Phone, errors);
        if (string.IsNullOrEmpty(request.Password))
        {
            errors["password"] = ["required"];
        }

        if (!request.HasConsented)
        {
            errors["hasConsented"] = ["required"];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var user = new User
        {
            UserName = email,
            Email = email,
            FullName = fullName,
            PhoneNumber = phone,
            ConsentAt = timeProvider.GetUtcNow(),
            LockoutEnabled = true,
        };

        IdentityResult result;
        try
        {
            result = await _userManager.CreateAsync(user, request.Password!);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            // The same email was registered at the same moment, for example by a second click.
            throw new DuplicateValueException(["email"]);
        }

        if (!result.Succeeded)
        {
            throw CreateFailure(result);
        }

        await SignInCustomerAsync(user, request.RememberMe);
        notifications.EmailConfirmationRequested(user.Email!, request.Language);
        return ToDto(user);
    }

    public async Task<CustomerDto?> SignInAsync(CustomerSignInRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null || await IsStaffAsync(user) || await _userManager.IsLockedOutAsync(user))
        {
            // Takes as long as checking a real password, so the response time does not reveal which emails exist.
            _userManager.PasswordHasher.HashPassword(new User(), request.Password);
            return null;
        }

        var result = await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (!result.Succeeded)
        {
            return null;
        }

        await SignInCustomerAsync(user, request.RememberMe);
        return ToDto(user);
    }

    public Task SignOutAsync() => HttpContext.SignOutAsync(CustomerAuthentication.Scheme);

    public async Task<CustomerDto?> GetCurrentAsync() =>
        await FindSignedInAsync() is { } signedIn ? ToDto(signedIn.User) : null;

    public async Task<int?> GetCurrentResellerLevelAsync() =>
        await GetCurrentIdAsync() is { } id ? await GetResellerLevelAsync(id) : null;

    public Task<int?> GetResellerLevelAsync(int customerId) =>
        context.Users.AsNoTracking().Where(user => user.Id == customerId && !context.UserRoles.Any(role => role.UserId == user.Id))
            .Select(user => user.ResellerLevel).SingleOrDefaultAsync();

    public async Task<int?> GetCurrentIdAsync()
    {
        var result = await HttpContext.AuthenticateAsync(CustomerAuthentication.Scheme);
        return result.Principal is { } principal
            && int.TryParse(_userManager.GetUserId(principal), CultureInfo.InvariantCulture, out var id)
                ? id
                : null;
    }

    public async Task<CustomerDto?> UpdateProfileAsync(UpdateCustomerProfileRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (await FindSignedInAsync() is not { } signedIn)
        {
            return null;
        }

        await SaveProfileAsync(signedIn.User, request.FullName, request.Phone);
        return ToDto(signedIn.User);
    }

    internal async Task SaveProfileAsync(User user, string? name, string? number)
    {
        var errors = new Dictionary<string, string[]>();
        var fullName = CustomerFields.CleanFullName(name, errors);
        var phone = CustomerFields.CleanPhone(number, errors);
        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        // Set directly: UserManager.SetPhoneNumberAsync would change the security stamp and end the session.
        user.FullName = fullName;
        user.PhoneNumber = phone;
        var result = await _userManager.UpdateAsync(user);
        if (result.Errors.Any(error => error.Code == nameof(IdentityErrorDescriber.ConcurrencyFailure)))
        {
            throw new OutdatedVersionException("The account was changed at the same moment.");
        }

        ThrowIfFailed(result);
    }

    public async Task<bool> ChangePasswordAsync(ChangePasswordRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (await FindSignedInAsync() is not { } signedIn)
        {
            return false;
        }

        var user = signedIn.User;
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

        // The new security stamp ends every session; this one continues with a fresh cookie.
        await SignInCustomerAsync(user, signedIn.IsPersistent);
        return true;
    }

    public async Task ConfirmEmailAsync(ConfirmEmailRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null || await IsStaffAsync(user))
        {
            throw InvalidLink();
        }

        // An account confirmed already still needs a valid token, so the answer never tells whether an email has one.
        var isValid = user.EmailConfirmed
            ? await _userManager.VerifyUserTokenAsync(
                user,
                _userManager.Options.Tokens.EmailConfirmationTokenProvider,
                UserManager<User>.ConfirmEmailTokenPurpose,
                request.Token)
            : (await _userManager.ConfirmEmailAsync(user, request.Token)).Succeeded;
        if (!isValid)
        {
            throw InvalidLink();
        }
    }

    public async Task<bool> ResendEmailConfirmationAsync(ResendEmailConfirmationRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (await FindSignedInAsync() is not { } signedIn || await IsStaffAsync(signedIn.User))
        {
            return false;
        }

        if (!signedIn.User.EmailConfirmed)
        {
            notifications.EmailConfirmationRequested(signedIn.User.Email!, request.Language);
        }

        return true;
    }

    public Task RequestPasswordResetAsync(ForgotPasswordRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        notifications.PasswordResetRequested(request.Email.Trim(), request.Language);
        return Task.CompletedTask;
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null || await IsStaffAsync(user))
        {
            throw InvalidLink();
        }

        var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (result.Errors.Any(error => error.Code == nameof(IdentityErrorDescriber.InvalidToken)))
        {
            throw InvalidLink();
        }

        if (!result.Succeeded)
        {
            throw new InvalidValueException(IdentityErrors.MapPasswordErrors(result, "newPassword"));
        }

        // A password reset must not lift an administrator's lock.
        if (user.LockoutEnd == DateTimeOffset.MaxValue)
        {
            return;
        }

        // Opening the emailed link proves more than a lockout after wrong passwords guards against.
        ThrowIfFailed(await _userManager.SetLockoutEndDateAsync(user, null));
        ThrowIfFailed(await _userManager.ResetAccessFailedCountAsync(user));
    }

    public async Task<bool> DeleteAsync(DeleteCustomerAccountRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (await FindSignedInAsync() is not { } signedIn)
        {
            return false;
        }

        var user = signedIn.User;
        var check = await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (!check.Succeeded)
        {
            throw new InvalidValueException(new Dictionary<string, string[]> { ["password"] = ["wrongPassword"] });
        }

        await DeleteAccountAsync(user);
        await SignOutAsync();
        return true;
    }

    internal async Task DeleteAccountAsync(User user)
    {
        // The shop keeps its orders for its records; they only lose the link to the account.
        await using (var transaction = await context.Database.BeginTransactionAsync())
        {
            var phone = Shop.Domain.Common.PhoneNumber.Normalize(user.PhoneNumber);
            var email = user.Email!.Trim().ToLowerInvariant();
            await context.CustomerNotes.Where(n => n.Email == email || (phone != null && n.Phone == phone)).ExecuteDeleteAsync();
            await context.Orders
                .Where(order => order.UserId == user.Id)
                .ExecuteUpdateAsync(setters => setters.SetProperty(order => order.UserId, (int?)null));
            ThrowIfFailed(await _userManager.DeleteAsync(user));
            await transaction.CommitAsync();
        }
    }

    private static CustomerDto ToDto(User user) => new(user.FullName ?? string.Empty, user.Email!, user.PhoneNumber, user.ResellerLevel, user.EmailConfirmed);

    private static InvalidValueException InvalidLink() =>
        new(new Dictionary<string, string[]> { ["token"] = ["invalidToken"] });

    private static Exception CreateFailure(IdentityResult result)
    {
        if (result.Errors.Any(error => error.Code is "DuplicateEmail" or "DuplicateUserName"))
        {
            return new DuplicateValueException(["email"]);
        }

        if (result.Errors.Any(error => error.Code is "InvalidEmail" or "InvalidUserName"))
        {
            return new InvalidValueException(new Dictionary<string, string[]> { ["email"] = ["invalid"] });
        }

        return new InvalidValueException(IdentityErrors.MapPasswordErrors(result, "password"));
    }

    private static void ThrowIfFailed(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(string.Join(' ', result.Errors.Select(error => error.Description)));
        }
    }

    private async Task<bool> IsStaffAsync(User user) => (await _userManager.GetRolesAsync(user)).Count > 0;

    private async Task SignInCustomerAsync(User user, bool isPersistent)
    {
        var principal = await signInManager.CreateUserPrincipalAsync(user);
        await HttpContext.SignInAsync(
            CustomerAuthentication.Scheme,
            principal,
            new AuthenticationProperties { IsPersistent = isPersistent });
    }

    /// <summary>
    /// Reads the customer cookie, which the staff session never replaces. CustomerSessionValidator has already
    /// checked it against the database.
    /// </summary>
    private async Task<SignedInCustomer?> FindSignedInAsync()
    {
        var result = await HttpContext.AuthenticateAsync(CustomerAuthentication.Scheme);
        if (result.Principal is not { } principal)
        {
            return null;
        }

        var user = await _userManager.GetUserAsync(principal);
        return user is null ? null : new SignedInCustomer(user, result.Properties?.IsPersistent ?? false);
    }

    private sealed record SignedInCustomer(User User, bool IsPersistent);
}
