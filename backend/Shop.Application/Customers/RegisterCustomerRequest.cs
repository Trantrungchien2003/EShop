using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Customers;

/// <param name="HasConsented">The customer accepted the privacy policy. Required.</param>
/// <param name="RememberMe">Keeps the session after the browser closes.</param>
public sealed record RegisterCustomerRequest(
    [MaxLength(CustomerFields.MaxFullNameLength)] string? FullName,
    [MaxLength(CustomerFields.MaxEmailLength)] string? Email,
    [MaxLength(CustomerFields.MaxPhoneInputLength)] string? Phone,
    [MaxLength(CustomerFields.MaxPasswordLength)] string? Password,
    bool HasConsented,
    bool RememberMe);
