using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Customers;

/// <param name="RememberMe">Keeps the session after the browser closes.</param>
public sealed record CustomerSignInRequest(
    [Required, EmailAddress, MaxLength(CustomerFields.MaxEmailLength)] string Email,
    [Required, MaxLength(CustomerFields.MaxPasswordLength)] string Password,
    bool RememberMe);
