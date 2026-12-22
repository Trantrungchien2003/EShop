namespace Shop.Application.Users;

/// <summary>Returned once when an administrator resets a staff password.</summary>
public sealed record ResetPasswordDto(string Password);
