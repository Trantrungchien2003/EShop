using System.Security.Cryptography;

namespace Shop.Infrastructure.Users;

internal static class StaffPasswordGenerator
{
    private const int PasswordLength = 20;

    // Without characters that look alike, such as l and 1.
    private const string PasswordCharacters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

    public static string Generate() => RandomNumberGenerator.GetString(PasswordCharacters, PasswordLength);
}
