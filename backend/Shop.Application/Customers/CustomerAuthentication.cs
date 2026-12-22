namespace Shop.Application.Customers;

/// <summary>
/// Customers have their own session cookie, apart from the staff one, so a customer session never reaches an admin
/// endpoint and a staff member can shop without signing out.
/// </summary>
public static class CustomerAuthentication
{
    /// <summary>The cookie scheme of customer sessions.</summary>
    public const string Scheme = "Customer";

    /// <summary>The authorization policy of the endpoints for signed-in customers.</summary>
    public const string Policy = "Customer";
}
