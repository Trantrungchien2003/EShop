namespace Shop.Application.Reviews;

public sealed record ReviewPurchase(string? FullName, bool Reviewed, int? OrderId);
