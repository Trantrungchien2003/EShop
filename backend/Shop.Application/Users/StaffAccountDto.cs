namespace Shop.Application.Users;

/// <summary>Summary of a staff account shown to administrators.</summary>
public sealed record StaffAccountDto(
    int Id,
    string Email,
    string Role,
    bool IsLocked,
    DateTimeOffset? LockedUntil,
    bool IsCurrentUser);
