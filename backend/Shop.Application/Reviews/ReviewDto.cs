namespace Shop.Application.Reviews;

public sealed record ReviewDto(int Id, string DisplayName, byte Rating, string? Comment, DateTimeOffset CreatedAt);
