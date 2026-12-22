using Anthropic;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Options;
using Shop.Application.Chats;

namespace Shop.Infrastructure.Chats;

/// <summary>Builds one client for the whole program, with the function-calling loop around it.</summary>
public sealed class AiChatClientProvider : IChatClientProvider, IDisposable
{
    /// <summary>Tool rounds allowed for one customer message before the answer must come.</summary>
    public const int MaxToolRounds = 6;

    private readonly IChatClient? _client;
    private readonly Google.GenAI.Client? _gemini;

    public AiChatClientProvider(IOptions<AiOptions> options)
    {
        ArgumentNullException.ThrowIfNull(options);
        var settings = options.Value;
        if (!settings.Enabled)
        {
            return;
        }

        var model = settings.EffectiveModel;
        var apiKey = string.IsNullOrWhiteSpace(settings.ApiKey) ? null : settings.ApiKey;
        IChatClient inner;
        switch (settings.Provider)
        {
            case AiProvider.Anthropic:
                var anthropic = apiKey is null ? new AnthropicClient() : new AnthropicClient { ApiKey = apiKey };
                inner = new CachedInstructionsChatClient(
                    anthropic.AsIChatClient(model, defaultMaxOutputTokens: ChatService.MaxReplyTokens));
                break;
            case AiProvider.Gemini:
                try
                {
                    _gemini = new Google.GenAI.Client(enterprise: false, apiKey: apiKey);
                }
                catch (ArgumentException) when (apiKey is null)
                {
                    // With no key in the environment either, the SDK throws here. Leave chat unavailable (503).
                    return;
                }

                inner = _gemini.AsIChatClient(model);
                break;
            default:
                throw new InvalidOperationException($"Unknown AI provider: {settings.Provider}.");
        }

        _client = inner.AsBuilder()
            .UseFunctionInvocation(configure: invoker => invoker.MaximumIterationsPerRequest = MaxToolRounds)
            .Build();
    }

    public IChatClient? GetClient() => _client;

    public void Dispose()
    {
        _client?.Dispose();
        // Google's IChatClient adapter does not dispose the underlying SDK client.
        _gemini?.Dispose();
    }
}
