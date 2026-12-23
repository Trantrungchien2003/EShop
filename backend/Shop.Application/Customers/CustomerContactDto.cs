namespace Shop.Application.Customers;

public sealed record CustomerContactDto(string? Phone, string? Email, IReadOnlyList<string> Names, bool HasAccount, int OrderCount, int LeadCount, DateTimeOffset LastActivityAt);
