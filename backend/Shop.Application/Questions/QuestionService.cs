using Shop.Application.Common;
using Shop.Application.Notifications;
using Shop.Domain.Questions;

namespace Shop.Application.Questions;

public class QuestionService(IQuestionRepository questions, INotificationScheduler scheduler,
    INotificationLogger logger, TimeProvider clock)
{
    private static InvalidValueException Invalid(string field) =>
        new(new Dictionary<string, string[]> { [field] = ["Invalid value."] });

    public async Task<bool> AskAsync(int productId, AskQuestionRequest request, CancellationToken ct)
    {
        if (!await questions.VisibleAsync(productId, ct)) return false;
        if (await questions.ExistsAsync(request.RequestId, ct)) return true;
        if (!request.HasConsented) throw Invalid("hasConsented");
        if (request.Language is not { } language) throw Invalid("language");

        ProductQuestion item;
        try
        {
            item = new ProductQuestion(productId, request.RequestId, language, request.AskerName ?? "",
                request.Email, request.Question ?? "", clock.GetUtcNow());
        }
        catch (ArgumentException ex)
        {
            throw Invalid(ex.ParamName!);
        }

        try
        {
            await questions.AddAsync(item, ct);
        }
        catch (DuplicateValueException)
        {
            // A concurrent submission with this request id already succeeded.
        }
        return true;
    }

    public async Task<AdminQuestionDto?> ChangeAsync(int id, UpdateQuestionRequest request, int userId, CancellationToken ct)
    {
        var item = await questions.FindAsync(id, ct);
        if (item is null) return null;
        if (!item.Version.SequenceEqual(request.Version)) throw new OutdatedVersionException("The question has changed.");
        if (item.Status == QuestionStatus.Rejected) throw Invalid("action");

        var notify = false;
        if (request.Action == "reject")
        {
            item.Reject();
        }
        else
        {
            if (request.Answer?.Trim().Length is null or 0 or > 2000) throw Invalid("answer");
            notify = item.Answer(request.Answer, userId, clock.GetUtcNow());
        }

        var result = await questions.SaveAsync(id, ct);
        if (notify)
        {
            try
            {
                scheduler.QuestionAnswered(id, item.AnswerText!);
            }
            catch (Exception ex)
            {
                logger.QueueFailed("QuestionAnswered", id, ex);
            }
        }
        return result;
    }
}
