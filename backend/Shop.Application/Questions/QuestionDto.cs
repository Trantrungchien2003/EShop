namespace Shop.Application.Questions;

public sealed record QuestionDto(int Id, string DisplayName, string Question, string Answer, DateTimeOffset AnsweredAt);
