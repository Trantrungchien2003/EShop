using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Users;

public sealed record CreateStaffAccountRequest(
    [Required, EmailAddress, MaxLength(256)] string Email,
    [Required] string Role);
