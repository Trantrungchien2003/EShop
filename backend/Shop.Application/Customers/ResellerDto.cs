namespace Shop.Application.Customers;

public sealed record ResellerDto(int UserId, string Email, string? FullName, int? ResellerLevel, DateTimeOffset? CreatedAt);
