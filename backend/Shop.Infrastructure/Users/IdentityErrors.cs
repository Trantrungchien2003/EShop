using Microsoft.AspNetCore.Identity;

namespace Shop.Infrastructure.Users;

/// <summary>Turns Identity's password errors into the codes the shop and the admin area show messages for.</summary>
internal static class IdentityErrors
{
    /// <param name="passwordField">The JSON name of the new password, for example <c>newPassword</c>.</param>
    /// <returns>
    /// <c>wrongPassword</c> under <c>currentPassword</c>, and <c>tooShort</c> or <c>tooWeak</c> under the new password.
    /// </returns>
    public static Dictionary<string, string[]> MapPasswordErrors(IdentityResult result, string passwordField)
    {
        ArgumentNullException.ThrowIfNull(result);

        var errors = new Dictionary<string, List<string>>();
        foreach (var error in result.Errors)
        {
            var (field, code) = error.Code switch
            {
                "PasswordMismatch" => ("currentPassword", "wrongPassword"),
                "PasswordTooShort" => (passwordField, "tooShort"),
                _ => (passwordField, "tooWeak"),
            };

            if (!errors.TryGetValue(field, out var list))
            {
                list = [];
                errors[field] = list;
            }

            if (!list.Contains(code))
            {
                list.Add(code);
            }
        }

        return errors.ToDictionary(pair => pair.Key, pair => pair.Value.ToArray());
    }
}
