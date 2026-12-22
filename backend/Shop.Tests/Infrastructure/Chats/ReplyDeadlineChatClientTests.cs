using Microsoft.Extensions.AI;
using Shop.Infrastructure.Chats;
using Shop.Tests.Api;

namespace Shop.Tests.Infrastructure.Chats;

public class ReplyDeadlineChatClientTests
{
    [Fact]
    public async Task AnAnswerInTimePassesThroughAsync()
    {
        using var client = new ReplyDeadlineChatClient(new FakeChatClient(), TimeSpan.FromMinutes(1), TimeProvider.System);

        var response = await client.GetResponseAsync("Xin chào", cancellationToken: CancellationToken.None);

        Assert.Equal(FakeChatClient.DefaultAnswer, response.Text);
    }

    [Fact]
    public async Task ALateAnswerEndsInATimeoutAsync()
    {
        using var client = new ReplyDeadlineChatClient(
            new HangingChatClient(), TimeSpan.FromMilliseconds(50), TimeProvider.System);

        await Assert.ThrowsAsync<TimeoutException>(
            () => client.GetResponseAsync("Xin chào", cancellationToken: CancellationToken.None));
    }

    [Fact]
    public async Task TheCallerCancellingStaysACancellationAsync()
    {
        using var client = new ReplyDeadlineChatClient(new HangingChatClient(), TimeSpan.FromMinutes(1), TimeProvider.System);
        using var browser = new CancellationTokenSource(TimeSpan.FromMilliseconds(50));

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => client.GetResponseAsync("Xin chào", cancellationToken: browser.Token));
    }

    /// <summary>A provider that never answers, as Gemini did when it was overloaded.</summary>
    private sealed class HangingChatClient : IChatClient
    {
        public async Task<ChatResponse> GetResponseAsync(
            IEnumerable<ChatMessage> messages, ChatOptions? options = null, CancellationToken cancellationToken = default)
        {
            await Task.Delay(Timeout.Infinite, cancellationToken);
            throw new InvalidOperationException("Unreachable: the delay never ends on its own.");
        }

        public IAsyncEnumerable<ChatResponseUpdate> GetStreamingResponseAsync(
            IEnumerable<ChatMessage> messages, ChatOptions? options = null, CancellationToken cancellationToken = default) =>
            throw new NotSupportedException();

        public object? GetService(Type serviceType, object? serviceKey = null) => null;

        public void Dispose()
        {
        }
    }
}
