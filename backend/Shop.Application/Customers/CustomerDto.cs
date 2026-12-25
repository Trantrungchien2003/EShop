namespace Shop.Application.Customers;

/// <summary>The signed-in customer's own details.</summary>
public sealed record CustomerDto(string FullName, string Email, string? Phone, int? ResellerLevel = null, bool EmailConfirmed = false);
