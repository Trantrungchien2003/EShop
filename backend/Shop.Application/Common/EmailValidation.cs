namespace Shop.Application.Common;

internal static class EmailValidation
{
    public const int MaxLength = 254;

    public static bool IsValid(string email) =>
        email.Length <= MaxLength && Domain.Common.EmailAddressRules.IsValid(email);
}
