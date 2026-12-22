using Anthropic;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Options;
using Shop.Application.Chats;

namespace Shop.Infrastructure.Chats;

/// <summary>Builds one Claude client for the whole program, with the function-calling loop around it.</summary>
public sealed class AnthropicChatClientProvider : IChatClientProvider, IDisposable
{
    /// <summary>Tool rounds allowed for one customer message before the answer must come.</summary>
    public const int MaxToolRounds = 6;

    private readonly IChatClient? _client;

    public AnthropicChatClientProvider(IOptions<AiOptions> options)
    {
        ArgumentNullException.ThrowIfNull(options);
        var settings = options.Value;
        if (!settings.Enabled)
        {
            return;
        }

        var anthropic = string.IsNullOrWhiteSpace(settings.ApiKey)
            ? new AnthropicClient()
            : new AnthropicClient { ApiKey = settings.ApiKey };
        _client = new CachedInstructionsChatClient(
                anthropic.AsIChatClient(settings.Model, defaultMaxOutputTokens: ChatService.MaxReplyTokens))
            .AsBuilder()
            .UseFunctionInvocation(configure: invoker => invoker.MaximumIterationsPerRequest = MaxToolRounds)
            .Build();
    }

    public IChatClient? GetClient() => _client;

    public void Dispose() => _client?.Dispose();
}
