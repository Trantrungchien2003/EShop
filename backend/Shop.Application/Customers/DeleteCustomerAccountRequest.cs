using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Customers;

/// <param name="Password">The current password, so that a session left open is not enough.</param>
public sealed record DeleteCustomerAccountRequest(
    [Required, MaxLength(CustomerFields.MaxPasswordLength)] string Password);
