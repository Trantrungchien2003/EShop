using Shop.Application.Common;
using Shop.Domain.Common;

namespace Shop.Application.Customers;

/// <summary>
/// Checks and cleans what customers enter about themselves. Errors are codes by JSON field name, which the shop
/// turns into messages: <c>required</c>, <c>tooLong</c> and <c>invalid</c>.
/// </summary>
public static class CustomerFields
{
    public const int MaxFullNameLength = 100;

    public const int MaxEmailLength = EmailValidation.MaxLength;

    /// <summary>Before cleaning: spaces, dots and dashes make a number longer than the 20 characters stored.</summary>
    public const int MaxPhoneInputLength = 40;

    /// <summary>Long enough for any passphrase, short enough that hashing it stays cheap.</summary>
    public const int MaxPasswordLength = 128;

    public static string? CleanFullName(string? value, IDictionary<string, string[]> errors)
    {
        ArgumentNullException.ThrowIfNull(errors);

        var fullName = value?.Trim() ?? string.Empty;
        if (fullName.Length == 0)
        {
            errors["fullName"] = ["required"];
            return null;
        }

        if (fullName.Length > MaxFullNameLength)
        {
            errors["fullName"] = ["tooLong"];
            return null;
        }

        return fullName;
    }

    public static string? CleanEmail(string? value, IDictionary<string, string[]> errors)
    {
        ArgumentNullException.ThrowIfNull(errors);

        var email = value?.Trim() ?? string.Empty;
        if (email.Length == 0)
        {
            errors["email"] = ["required"];
            return null;
        }

        if (!EmailValidation.IsValid(email))
        {
            errors["email"] = ["invalid"];
            return null;
        }

        return email;
    }

    /// <summary>The phone number is optional.</summary>
    /// <returns>The number after <see cref="PhoneNumber.Normalize"/>, or null when it is empty or not valid.</returns>
    public static string? CleanPhone(string? value, IDictionary<string, string[]> errors)
    {
        ArgumentNullException.ThrowIfNull(errors);

        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var phone = PhoneNumber.Normalize(value);
        if (phone is null)
        {
            errors["phone"] = ["invalid"];
        }

        return phone;
    }
}
