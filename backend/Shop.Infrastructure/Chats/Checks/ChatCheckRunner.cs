using System.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Chats;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Chats.Checks;

internal sealed class ChatCheckRunner(IServiceProvider services, ChatCheckOptions options, TextWriter output)
{
    private readonly List<Guid> _sessionIds = [];
    private readonly ChatCheckReport _report = new();

    public async Task<int> RunAsync(CancellationToken cancellationToken)
    {
        try
        {
            var passed = 0;
            var elapsed = new Stopwatch();
            foreach (var question in options.Questions)
            {
                cancellationToken.ThrowIfCancellationRequested();
                var remaining = options.Delay - elapsed.Elapsed;
                if (elapsed.IsRunning && remaining > TimeSpan.Zero)
                {
                    await Task.Delay(remaining, cancellationToken);
                }

                elapsed.Restart();
                var problems = await AskAsync(question, cancellationToken);
                if (problems.Count == 0)
                {
                    passed++;
                    await output.WriteLineAsync(FormattableString.Invariant(
                        $"PASS {question.Id} ({elapsed.Elapsed.TotalSeconds:F1} s)"));
                }
                else
                {
                    await output.WriteLineAsync($"FAIL {question.Id}: {string.Join("; ", problems)}");
                }
            }

            cancellationToken.ThrowIfCancellationRequested();
            await output.WriteLineAsync($"{passed}/{options.Questions.Count} passed");
            return passed == options.Questions.Count ? 0 : 1;
        }
        finally
        {
            try
            {
                await _report.WriteAsync(options.ReportPath);
                await output.WriteLineAsync(options.ReportPath);
            }
            finally
            {
                if (!options.Keep && _sessionIds.Count > 0)
                {
                    await using var scope = services.CreateAsyncScope();
                    await scope.ServiceProvider.GetRequiredService<ShopDbContext>().ChatSessions
                        .Where(session => _sessionIds.Contains(session.Id))
                        .ExecuteDeleteAsync(CancellationToken.None);
                }
            }
        }
    }

    private async Task<IReadOnlyList<string>> AskAsync(ChatCheckQuestion question, CancellationToken cancellationToken)
    {
        await using var scope = services.CreateAsyncScope();
        var chat = scope.ServiceProvider.GetRequiredService<ChatService>();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var request = new SendChatMessageRequest(null, question.Language, question.Currency, question.Question);
        ChatReplyDto reply;
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                reply = await chat.SendAsync(request, cancellationToken);
                break;
            }
            catch (ChatUnavailableException exception) when (attempt == 1
                && !cancellationToken.IsCancellationRequested && IsTransient(exception))
            {
                await output.WriteLineAsync(FormattableString.Invariant(
                    $"waiting {options.RetryWait.TotalSeconds:0} s before retrying {question.Id}"));
                await Task.Delay(options.RetryWait, cancellationToken);
            }
            catch (ChatUnavailableException exception)
            {
                cancellationToken.ThrowIfCancellationRequested();
                var cause = exception.InnerException ?? exception;
                string[] errors = [$"assistant unavailable ({cause.GetType().Name}: {cause.Message.ReplaceLineEndings(" ")})"];
                _report.Append(question, null, [], errors);
                return errors;
            }
            finally
            {
                // SendAsync can be cancelled after saving the new session but before returning its id.
                // This scope handles just one question and always starts a new conversation.
                _sessionIds.AddRange(context.ChatSessions.Local.Select(session => session.Id));
            }
        }

        var now = scope.ServiceProvider.GetRequiredService<TimeProvider>().GetUtcNow();
        var catalog = await ChatCheckProduct.LoadAsync(context, now);
        var problems = new ChatAnswerChecker(catalog).Check(question, reply);
        _report.Append(question, reply, catalog, problems);
        return problems;
    }

    private static bool IsTransient(Exception? cause)
    {
        for (; cause is not null; cause = cause.InnerException)
        {
            if (cause is TimeoutException or TaskCanceledException)
            {
                return true;
            }

            int? status = cause switch
            {
                // Gemini's errors are HttpRequestExceptions that keep the status only in their own property.
                Google.GenAI.ApiException gemini => gemini.StatusCode,
                HttpRequestException http => (int?)http.StatusCode,
                Anthropic.Exceptions.AnthropicApiException anthropic => (int?)anthropic.StatusCode,
                _ => null,
            };
            if (status is not null)
            {
                return status is 429 or >= 500 and < 600;
            }
        }

        return false;
    }
}
