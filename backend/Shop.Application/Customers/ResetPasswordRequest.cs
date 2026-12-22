using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Customers;

/// <param name="Token">From the link in the password reset email.</param>
public sealed record ResetPasswordRequest(
    [Required, MaxLength(CustomerFields.MaxEmailLength)] string Email,
    [Required, MaxLength(2048)] string Token,
    [Required, MaxLength(CustomerFields.MaxPasswordLength)] string NewPassword);
