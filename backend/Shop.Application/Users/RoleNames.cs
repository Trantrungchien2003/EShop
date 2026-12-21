namespace Shop.Application.Users;

/// <summary>The staff roles. Customers have no role.</summary>
public static class RoleNames
{
    public const string Administrator = "Administrator";

    public const string Sales = "Sales";

    /// <summary>Warehouse and technical staff.</summary>
    public const string Warehouse = "Warehouse";

    public static IReadOnlyList<string> All { get; } = [Administrator, Sales, Warehouse];
}
