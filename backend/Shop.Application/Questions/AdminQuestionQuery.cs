using System.ComponentModel.DataAnnotations;
using Shop.Domain.Questions;

namespace Shop.Application.Questions;

public sealed record AdminQuestionQuery
{
    [EnumDataType(typeof(QuestionStatus))]
    public QuestionStatus Status { get; init; } = QuestionStatus.Pending;
    [MaxLength(100)]
    public string? Search { get; init; }
    [Range(1, 100_000)]
    public int Page { get; init; } = 1;
    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
