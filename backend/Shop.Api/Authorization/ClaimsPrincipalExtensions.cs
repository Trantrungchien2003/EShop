using System.Globalization;
using System.Security.Claims;

namespace Shop.Api.Authorization;

public static class ClaimsPrincipalExtensions
{
    public static int GetUserId(this ClaimsPrincipal user)
    {
        var value = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(value, CultureInfo.InvariantCulture, out var id)
            ? id
            : throw new InvalidOperationException("The current user id claim is missing.");
    }
}
