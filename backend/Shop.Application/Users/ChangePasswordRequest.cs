using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Users;

public sealed record ChangePasswordRequest(
    [Required, MaxLength(128)] string CurrentPassword,
    [Required, MaxLength(128)] string NewPassword);
