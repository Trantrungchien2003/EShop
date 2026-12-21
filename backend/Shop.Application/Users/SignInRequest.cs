using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Users;

public sealed record SignInRequest(
    [Required, EmailAddress, MaxLength(256)] string Email,
    [Required, MaxLength(128)] string Password);
