using Shop.Domain.Common;

namespace Shop.Domain.Questions;

public class ProductQuestion
{
    private ProductQuestion() { }

    public ProductQuestion(int productId, Guid requestId, Language language, string askerName, string? email, string question, DateTimeOffset now)
    {
        askerName = askerName.Trim();
        question = question.Trim();
        email = email?.Trim();
        if (askerName.Length is < 1 or > 100) throw new ArgumentException("Invalid name.", nameof(askerName));
        if (question.Length is < 5 or > 1000) throw new ArgumentException("Invalid question.", nameof(question));
        if (!string.IsNullOrEmpty(email) && !EmailAddressRules.IsValid(email)) throw new ArgumentException("Invalid email.", nameof(email));
        if (requestId == Guid.Empty) throw new ArgumentException("Missing request id.", nameof(requestId));
        if (!Enum.IsDefined(language)) throw new ArgumentException("Invalid language.", nameof(language));

        ProductId = productId;
        RequestId = requestId;
        Language = language;
        AskerName = askerName;
        DisplayName = CustomerName.ShortName(askerName);
        Email = string.IsNullOrEmpty(email) ? null : email;
        Question = question;
        CreatedAt = ConsentAt = now;
    }

    public int Id { get; private set; }
    public int ProductId { get; private set; }
    public Guid RequestId { get; private set; }
    public string AskerName { get; private set; } = null!;
    public string DisplayName { get; private set; } = null!;
    public string? Email { get; private set; }
    public string Question { get; private set; } = null!;
    public Language Language { get; private set; }
    public DateTimeOffset ConsentAt { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public QuestionStatus Status { get; private set; }
    public string? AnswerText { get; private set; }
    public DateTimeOffset? AnsweredAt { get; private set; }
    public int? AnsweredByUserId { get; private set; }
    public byte[] Version { get; private set; } = [];

    public bool Answer(string text, int userId, DateTimeOffset now)
    {
        if (Status == QuestionStatus.Rejected) throw new InvalidOperationException("Rejected question.");
        text = text.Trim();
        if (text.Length is < 1 or > 2000) throw new ArgumentException("Invalid answer.", nameof(text));
        var notify = Status == QuestionStatus.Pending && Email is not null;
        Status = QuestionStatus.Answered;
        AnswerText = text;
        AnsweredByUserId = userId;
        AnsweredAt = now;
        return notify;
    }

    public void Reject()
    {
        if (Status == QuestionStatus.Rejected) throw new InvalidOperationException("Already rejected.");
        Status = QuestionStatus.Rejected;
    }
}
