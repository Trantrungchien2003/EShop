namespace Shop.Application.Users;

/// <param name="Roles">Empty for customers.</param>
public sealed record CurrentUserDto(int Id, string Email, IReadOnlyList<string> Roles);
