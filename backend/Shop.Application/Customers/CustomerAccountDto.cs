namespace Shop.Application.Customers;

public sealed record CustomerAccountDto(string? FullName, string Email, string? Phone, DateTimeOffset? CreatedAt, int? ResellerLevel);
