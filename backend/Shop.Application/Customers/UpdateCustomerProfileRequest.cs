using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Customers;

/// <summary>The details a customer can change. The email stays, because it is how they sign in.</summary>
public sealed record UpdateCustomerProfileRequest(
    [MaxLength(CustomerFields.MaxFullNameLength)] string? FullName,
    [MaxLength(CustomerFields.MaxPhoneInputLength)] string? Phone);
