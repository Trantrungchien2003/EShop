namespace Shop.Application.Users;

public sealed record CustomerAccountRow(int Id, string Email, string? FullName, string? Phone, DateTimeOffset? CreatedAt, int? ResellerLevel, bool IsLocked, int OrderCount);
