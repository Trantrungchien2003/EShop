using System.Globalization;
using System.Net;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Chats;
using Shop.Domain.Common;
using Shop.Infrastructure.Chats.Checks;
using Shop.Infrastructure.Persistence;
using Shop.Infrastructure.Persistence.Seeding;

namespace Shop.Tests.Api;

public class ChatCheckRunnerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Theory]
    [InlineData(false, true)]
    [InlineData(true, false)]
    public async Task ChecksOnlyTheSelectedQuestionsAndCleansUpItsOwnSessionsAsync(bool keep, bool allPass)
    {
        api.ChatProvider.Enabled = true;
        api.Chat.Reset();
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        await new SampleDataSeeder(context, TimeProvider.System).SeedAsync();
        var existing = await scope.ServiceProvider.GetRequiredService<ChatService>().SendAsync(
            new(null, Language.En, CurrencyCode.Usd, "Hello"), CancellationToken.None);
        var before = await context.ChatSessions.Select(session => session.Id).ToListAsync();

        api.Chat.Reset();
        api.Chat.ThenCall("get_product", new() { ["slug"] = "tai-nghe-chup-tai-chong-on-achoen-ach-h70" });
        api.Chat.ThenAnswer("Giá bán hiện tại của ACH-H70 là 1.607.000 ₫.");
        var second = allPass ? "The shop does not sell this speaker." : "The shop sells this speaker.";
        api.Chat.ThenAnswer(second);
        using var output = new StringWriter(CultureInfo.InvariantCulture);
        var path = Path.Combine(Path.GetTempPath(), $"chat-check-{Guid.NewGuid():N}.md");
        List<string> args = ["--only", "vi-09,en-09", "--delay", "0", "--retry-wait", "0", "--report", path];
        if (keep)
        {
            args.Add("--keep");
        }

        try
        {
            var exitCode = await api.Services.RunChatCheckAsync(args, output);

            Assert.Equal(allPass ? 0 : 1, exitCode);
            var lines = output.ToString().Split(Environment.NewLine, StringSplitOptions.RemoveEmptyEntries);
            Assert.Equal(4, lines.Length);
            Assert.StartsWith("PASS vi-09 (", lines[0], StringComparison.Ordinal);
            Assert.StartsWith(allPass ? "PASS en-09 (" : "FAIL en-09: does not say", lines[1], StringComparison.Ordinal);
            Assert.Equal(allPass ? "2/2 passed" : "1/2 passed", lines[2]);
            Assert.Equal(path, lines[3]);
            var markdown = await File.ReadAllTextAsync(path);
            Assert.Contains("vi-09 — price (vi, VND)", markdown, StringComparison.Ordinal);
            Assert.Contains("ACH-H70 (1607000 VND)", markdown, StringComparison.Ordinal);
            Assert.Contains("Expected handoff: none", markdown, StringComparison.Ordinal);
            Assert.Contains("Actual handoff: none", markdown, StringComparison.Ordinal);
            Assert.Contains("en-09 — notSold (en, USD)", markdown, StringComparison.Ordinal);
            Assert.Contains("Do you have the JBL Flip 6 speaker?", markdown, StringComparison.Ordinal);
            Assert.Contains(second, markdown, StringComparison.Ordinal);
            Assert.Equal(3, api.Chat.Calls.Count);
            Assert.Equal(3, api.Chat.Calls[^1].Count);
            Assert.Contains("English", api.Chat.Calls[^1][1].Text, StringComparison.Ordinal);
            Assert.Contains("USD", api.Chat.Calls[^1][1].Text, StringComparison.Ordinal);

            var after = await context.ChatSessions.AsNoTracking().ToListAsync();
            Assert.Contains(after, session => session.Id == existing.SessionId);
            var created = after.Where(session => !before.Contains(session.Id)).ToList();
            Assert.Equal(keep ? 2 : 0, created.Count);
            Assert.All(created, session => Assert.Equal(1, session.UserMessageCount));
        }
        finally
        {
            File.Delete(path);
        }
    }

    [Fact]
    public async Task ReportsAnUnavailableAssistantBeforeAskingAnythingAsync()
    {
        api.Chat.Reset();
        api.ChatProvider.Enabled = false;
        using var output = new StringWriter(CultureInfo.InvariantCulture);
        var code = await api.Services.RunChatCheckAsync([], output);

        Assert.Equal(2, code);
        Assert.Equal("The assistant is off: set Ai:Enabled and an API key.", output.ToString().Trim());
        Assert.Empty(api.Chat.Calls);
    }

    [Fact]
    public async Task RefusesReportsInsideTheRepositoryBeforeCallingTheModelAsync()
    {
        api.Chat.Reset();
        api.ChatProvider.Enabled = true;
        using var output = new StringWriter(CultureInfo.InvariantCulture);
        var path = Path.Combine(AppContext.BaseDirectory, "chat-check.md");
        var code = await api.Services.RunChatCheckAsync(["--report", path, "--only", "vi-09"], output);

        Assert.Equal(1, code);
        Assert.Contains("outside the repository", output.ToString(), StringComparison.Ordinal);
        Assert.Empty(api.Chat.Calls);
    }

    [Theory]
    [InlineData(401, false)]
    [InlineData(403, false)]
    [InlineData(404, false)]
    [InlineData(429, true)]
    [InlineData(503, true)]
    [InlineData(0, true)]
    [InlineData(-1, true)]
    [InlineData(-2, false)]
    public Task RetriesOnlyTransientFailuresOnceAndReportsFailureAsync(int status, bool transient) =>
        AssertRetriedOnlyWhenTransientAsync(() => status switch
        {
            0 => new TimeoutException("timeout"),
            -1 => new TaskCanceledException("provider cancelled"),
            -2 => new ChatUnavailableException("content filter"),
            _ => new HttpRequestException("HTTP failure", null, (HttpStatusCode)status),
        }, transient);

    [Theory]
    [InlineData(400, false)]
    [InlineData(429, true)]
    [InlineData(503, true)]
    public Task RetriesGeminiRateLimitsAndServerErrorsOnceAsync(int status, bool transient) =>
        AssertRetriedOnlyWhenTransientAsync(() => status < 500
            ? new Google.GenAI.ClientError("Gemini failure", status, "RESOURCE_EXHAUSTED", null)
            : new Google.GenAI.ServerError("Gemini failure", status, "UNAVAILABLE", null), transient);

    private async Task AssertRetriedOnlyWhenTransientAsync(Func<Exception> failure, bool transient)
    {
        api.Chat.Reset();
        api.ChatProvider.Enabled = true;
        for (var index = 0; index < 2; index++)
        {
            api.Chat.Then(_ => throw failure());
        }

        var path = Path.Combine(Path.GetTempPath(), $"chat-check-{Guid.NewGuid():N}.md");
        using var output = new StringWriter(CultureInfo.InvariantCulture);
        try
        {
            var code = await api.Services.RunChatCheckAsync(
                ["--only", "vi-01,", "--delay", "0", "--retry-wait", "0", "--report", path], output);
            Assert.Equal(1, code);
            Assert.Equal(transient ? 2 : 1, api.Chat.Calls.Count);
            Assert.Equal(transient, output.ToString().Contains("waiting 0 s before retrying vi-01", StringComparison.Ordinal));
            Assert.Contains("FAIL vi-01", output.ToString(), StringComparison.Ordinal);
            Assert.Contains("assistant unavailable", await File.ReadAllTextAsync(path), StringComparison.Ordinal);
        }
        finally
        {
            File.Delete(path);
        }
    }

    [Fact]
    public async Task CancellationKeepsCompletedAnswersAndCleansUpAsync()
    {
        api.Chat.Reset();
        api.ChatProvider.Enabled = true;
        using var stop = new CancellationTokenSource();
        api.Chat.ThenAnswer("Tôi đã nhận được câu hỏi.");
        api.Chat.Then(_ =>
        {
            stop.Cancel();
            throw new TaskCanceledException();
        });

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var before = await context.ChatSessions.CountAsync();
        var path = Path.Combine(Path.GetTempPath(), $"chat-check-{Guid.NewGuid():N}.md");
        using var output = new StringWriter(CultureInfo.InvariantCulture);
        try
        {
            var code = await api.Services.RunChatCheckAsync(
                ["--only", "vi-01,vi-02,vi-03", "--delay", "0", "--retry-wait", "0", "--report", path],
                output, stop.Token);
            Assert.Equal(130, code);
            Assert.Equal(2, api.Chat.Calls.Count);
            Assert.Equal(before, await context.ChatSessions.CountAsync());
            var report = await File.ReadAllTextAsync(path);
            Assert.Contains("Tôi đã nhận được câu hỏi.", report, StringComparison.Ordinal);
            Assert.DoesNotContain("vi-03", report, StringComparison.Ordinal);
        }
        finally
        {
            File.Delete(path);
        }
    }

    [Theory]
    [InlineData("--unknown", null)]
    [InlineData("--delay", "-1")]
    [InlineData("--only", "bogus")]
    [InlineData("--only", ", ")]
    public async Task InvalidOptionsFailBeforeCheckingAvailabilityAsync(string option, string? value)
    {
        api.Chat.Reset();
        api.ChatProvider.Enabled = false;
        using var output = new StringWriter(CultureInfo.InvariantCulture);
        var code = await api.Services.RunChatCheckAsync(value is null ? [option] : [option, value], output);
        Assert.Equal(1, code);
        Assert.Empty(api.Chat.Calls);
    }
}
