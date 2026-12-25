using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Customers;

public sealed record ConfirmEmailRequest(
    [MaxLength(CustomerFields.MaxEmailLength)] string Email,
    [Required, MaxLength(2048)] string Token);
