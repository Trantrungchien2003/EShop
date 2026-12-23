namespace Shop.Application.Reviews;

public sealed record ReviewEligibility(bool CanReview, string? Reason, string DisplayName);
