using Microsoft.Extensions.AI;

namespace Shop.Tests.Api;

/// <summary>
/// Stands in for the AI provider. Each call takes the next scripted step; without one it answers with plain text.
/// It runs inside the real function-calling loop, so tools reach the test database.
/// </summary>
public sealed class FakeChatClient : IChatClient
{
    public const string DefaultAnswer = "Xin chào, tôi có thể giúp gì?";

    private readonly Queue<Func<IReadOnlyList<ChatMessage>, ChatResponse>> _steps = new();

    /// <summary>The messages of every call, in order.</summary>
    public List<IReadOnlyList<ChatMessage>> Calls { get; } = [];

    public List<ChatOptions?> Options { get; } = [];

    public void Reset()
    {
        _steps.Clear();
        Calls.Clear();
        Options.Clear();
    }

    public void Then(Func<IReadOnlyList<ChatMessage>, ChatResponse> step) => _steps.Enqueue(step);

    public void ThenCall(string name, Dictionary<string, object?> arguments) =>
        Then(_ => new ChatResponse(new ChatMessage(
            ChatRole.Assistant, [new FunctionCallContent($"call-{Guid.NewGuid():N}", name, arguments)])));

    public void ThenAnswer(string text) => Then(_ => new ChatResponse(new ChatMessage(ChatRole.Assistant, text)));

    public void ThenFail() => Then(_ => throw new HttpRequestException("The provider is down."));

    public Task<ChatResponse> GetResponseAsync(
        IEnumerable<ChatMessage> messages, ChatOptions? options = null, CancellationToken cancellationToken = default)
    {
        var list = messages.ToList();
        Calls.Add(list);
        Options.Add(options);
        var response = _steps.TryDequeue(out var step)
            ? step(list)
            : new ChatResponse(new ChatMessage(ChatRole.Assistant, DefaultAnswer));
        return Task.FromResult(response);
    }

    public IAsyncEnumerable<ChatResponseUpdate> GetStreamingResponseAsync(
        IEnumerable<ChatMessage> messages, ChatOptions? options = null, CancellationToken cancellationToken = default) =>
        throw new NotSupportedException();

    public object? GetService(Type serviceType, object? serviceKey = null) => null;

    public void Dispose()
    {
    }
}
