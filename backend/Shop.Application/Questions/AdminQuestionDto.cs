using Shop.Domain.Common;
using Shop.Domain.Questions;

namespace Shop.Application.Questions;

public sealed record AdminQuestionDto(int Id, int ProductId, string ProductSku, string ProductName,
    string AskerName, string? Email, string Question, Language Language, DateTimeOffset CreatedAt,
    QuestionStatus Status, string? Answer, DateTimeOffset? AnsweredAt, byte[] Version);
