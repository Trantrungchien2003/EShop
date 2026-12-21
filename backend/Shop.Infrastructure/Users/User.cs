using Microsoft.AspNetCore.Identity;

namespace Shop.Infrastructure.Users;

/// <summary>
/// A staff member or customer account. It is not in Domain because it depends on ASP.NET Core Identity.
/// </summary>
public class User : IdentityUser<int>
{
}
