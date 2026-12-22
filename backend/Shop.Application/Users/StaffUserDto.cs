namespace Shop.Application.Users;

/// <summary>Minimal staff account representation for assignees and audit display.</summary>
public sealed record StaffUserDto(int Id, string Email);
