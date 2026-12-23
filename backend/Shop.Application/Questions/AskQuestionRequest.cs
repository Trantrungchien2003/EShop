using Shop.Domain.Common;

namespace Shop.Application.Questions;

public sealed record AskQuestionRequest(Guid RequestId, Language? Language, string? AskerName,
    string? Email, string? Question, bool HasConsented, string? Website);
