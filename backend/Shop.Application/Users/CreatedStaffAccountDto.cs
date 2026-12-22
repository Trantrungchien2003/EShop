namespace Shop.Application.Users;

/// <summary>Returned once when an administrator creates a staff account.</summary>
public sealed record CreatedStaffAccountDto(int Id, string Email, string Password);
