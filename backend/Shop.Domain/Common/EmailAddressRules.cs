using System.Net.Mail;

namespace Shop.Domain.Common;

public static class EmailAddressRules
{
    public const int MaxLength = 256;

    public static bool IsValid(string email) =>
        email.Length <= MaxLength
        && !email.Any(char.IsWhiteSpace)
        && MailAddress.TryCreate(email, out var parsed)
        && string.Equals(parsed.Address, email, StringComparison.Ordinal)
        && parsed.Host.Contains('.', StringComparison.Ordinal)
        && !parsed.Host.StartsWith('.')
        && !parsed.Host.EndsWith('.');
}
