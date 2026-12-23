using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Questions;

public sealed record UpdateQuestionRequest([Required, RegularExpression("answer|reject")] string Action,
    string? Answer, [Required, MinLength(1)] byte[] Version);
