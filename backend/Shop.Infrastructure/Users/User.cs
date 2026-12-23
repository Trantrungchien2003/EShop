using Microsoft.AspNetCore.Identity;

namespace Shop.Infrastructure.Users;

/// <summary>
/// A staff member or customer account. It is not in Domain because it depends on ASP.NET Core Identity.
/// Staff accounts have a role and customer accounts have none; each signs in only on its own side of the shop.
/// </summary>
public class User : IdentityUser<int>
{
    public int? ResellerLevel { get; set; }

    /// <summary>The customer's name. Empty for staff.</summary>
    public string? FullName { get; set; }

    /// <summary>When the customer accepted the privacy policy on registering. Empty for staff.</summary>
    public DateTimeOffset? ConsentAt { get; set; }
}
