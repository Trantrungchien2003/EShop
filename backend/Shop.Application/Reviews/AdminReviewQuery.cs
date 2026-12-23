using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Reviews;

public sealed record AdminReviewQuery
{
    [RegularExpression("visible|hidden")]
    public string? Status { get; init; }
    [Range(1, 5)]
    public int? Rating { get; init; }
    [MaxLength(100)]
    public string? Search { get; init; }
    [Range(1, 100_000)]
    public int Page { get; init; } = 1;
    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
