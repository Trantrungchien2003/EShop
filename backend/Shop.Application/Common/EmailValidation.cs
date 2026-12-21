using System.Net.Mail;

namespace Shop.Application.Common;

internal static class EmailValidation
{
    public const int MaxLength = 254;

    public static bool IsValid(string email) =>
        email.Length <= MaxLength
        && !email.Any(char.IsWhiteSpace)
        && MailAddress.TryCreate(email, out var parsed)
        && string.Equals(parsed.Address, email, StringComparison.Ordinal)
        && parsed.Host.Contains('.', StringComparison.Ordinal)
        && !parsed.Host.StartsWith('.')
        && !parsed.Host.EndsWith('.');
}
