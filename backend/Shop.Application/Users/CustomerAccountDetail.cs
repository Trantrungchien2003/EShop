namespace Shop.Application.Users;

public sealed record CustomerAccountDetail(int Id, string Email, string? FullName, string? Phone, DateTimeOffset? CreatedAt, int? ResellerLevel, bool IsLocked, DateTimeOffset? LockedUntil, IReadOnlyList<CustomerOrderRow> Orders, int OrderCount, string ConcurrencyStamp);
