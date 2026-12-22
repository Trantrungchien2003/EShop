using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Customers;

/// <param name="Language">The language of the email and of the page its link opens.</param>
public sealed record ForgotPasswordRequest(
    [Required, EmailAddress, MaxLength(CustomerFields.MaxEmailLength)] string Email,
    Language Language);
