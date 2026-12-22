using Anthropic.Models.Messages;
using Microsoft.Extensions.AI;

namespace Shop.Infrastructure.Chats;

/// <summary>
/// Marks the first system message for prompt caching, so the fixed instructions and the tools that come before
/// them are read from the cache on later messages. Prefixes shorter than the model's minimum are not cached.
/// </summary>
public sealed class CachedInstructionsChatClient(IChatClient innerClient) : DelegatingChatClient(innerClient)
{
    public override Task<ChatResponse> GetResponseAsync(
        IEnumerable<ChatMessage> messages, ChatOptions? options = null, CancellationToken cancellationToken = default) =>
        base.GetResponseAsync(MarkInstructions(messages), options, cancellationToken);

    public override IAsyncEnumerable<ChatResponseUpdate> GetStreamingResponseAsync(
        IEnumerable<ChatMessage> messages, ChatOptions? options = null, CancellationToken cancellationToken = default) =>
        base.GetStreamingResponseAsync(MarkInstructions(messages), options, cancellationToken);

    private static List<ChatMessage> MarkInstructions(IEnumerable<ChatMessage> messages)
    {
        var list = messages.ToList();
        var instructions = list.FirstOrDefault(message => message.Role == ChatRole.System);
        if (instructions?.Contents.LastOrDefault() is TextContent text)
        {
            text.WithCacheControl(new CacheControlEphemeral());
        }

        return list;
    }
}
