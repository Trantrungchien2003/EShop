using Anthropic;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Options;
using Shop.Application.Chats;

namespace Shop.Infrastructure.Chats;

/// <summary>
/// Builds shared clients for customer chat (tools and a deadline) and single draft calls (no tools or SDK retries).
/// </summary>
public sealed class AiChatClientProvider : IChatClientProvider, IDisposable
{
    /// <summary>Tool rounds allowed for one customer message before the answer must come.</summary>
    public const int MaxToolRounds = 6;

    /// <summary>The Gemini API version that serves the model aliases such as <c>gemini-flash-lite-latest</c>.</summary>
    public const string GeminiApiVersion = "v1beta";

    /// <summary>
    /// How long a customer waits for one answer, tool rounds included. Next.js gives up on a forwarded request
    /// after 30 seconds, so the API must answer first, with 503 and the contact options.
    /// </summary>
    public static readonly TimeSpan ReplyTimeout = TimeSpan.FromSeconds(25);

    /// <summary>How long one call to Gemini may take; the SDK has no limit of its own.</summary>
    public static readonly TimeSpan GeminiRequestTimeout = TimeSpan.FromSeconds(15);

    /// <summary>Calls to Gemini for one model round: a busy or failing server (5xx) gets one more try.</summary>
    public const int GeminiAttempts = 2;

    /// <summary>
    /// The answers worth a second try. A rate limit (429) is counted per minute, so trying again a second later
    /// only fails again.
    /// </summary>
    public static readonly IReadOnlyList<int> GeminiRetryStatusCodes = [500, 502, 503, 504];

    private readonly IChatClient? _client;
    private readonly IChatClient? _draftClient;
    private readonly Google.GenAI.Client? _draftGemini;
    private readonly Google.GenAI.Client? _gemini;

    public AiChatClientProvider(IOptions<AiOptions> options, TimeProvider timeProvider)
    {
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(timeProvider);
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
                var draft = apiKey is null ? new AnthropicClient { MaxRetries = 0 }
                    : new AnthropicClient { ApiKey = apiKey, MaxRetries = 0 };
                _draftClient = draft.AsIChatClient(model, defaultMaxOutputTokens: ChatService.MaxReplyTokens);
                var anthropic = apiKey is null ? new AnthropicClient() : new AnthropicClient { ApiKey = apiKey };
                inner = new CachedInstructionsChatClient(
                    anthropic.AsIChatClient(model, defaultMaxOutputTokens: ChatService.MaxReplyTokens));
                break;
            case AiProvider.Gemini:
                try
                {
                    _gemini = new Google.GenAI.Client(
                        enterprise: false, apiKey: apiKey, httpOptions: CreateGeminiHttpOptions());
                }
                catch (ArgumentException) when (apiKey is null)
                {
                    // With no key in the environment either, the SDK throws here. Leave chat unavailable (503).
                    return;
                }

                var draftOptions = CreateGeminiHttpOptions();
                draftOptions.RetryOptions = new() { Attempts = 1 };
                _draftGemini = new Google.GenAI.Client(enterprise: false, apiKey: apiKey, httpOptions: draftOptions);
                _draftClient = _draftGemini.AsIChatClient(model);
                inner = _gemini.AsIChatClient(model);
                break;
            default:
                throw new InvalidOperationException($"Unknown AI provider: {settings.Provider}.");
        }

        _client = inner.AsBuilder()
            .Use(client => new ReplyDeadlineChatClient(client, ReplyTimeout, timeProvider))
            .UseFunctionInvocation(configure: invoker => invoker.MaximumIterationsPerRequest = MaxToolRounds)
            .Build();
    }

    /// <summary>The API version, time limit and retries of every call to Gemini.</summary>
    public static Google.GenAI.Types.HttpOptions CreateGeminiHttpOptions() => new()
    {
        // The SDK calls API v1, where the "-latest" aliases (the default model) do not exist.
        ApiVersion = GeminiApiVersion,
        Timeout = (int)GeminiRequestTimeout.TotalMilliseconds,
        RetryOptions = new Google.GenAI.Types.HttpRetryOptions
        {
            Attempts = GeminiAttempts,
            InitialDelay = 0.5,
            MaxDelay = 1,
            HttpStatusCodes = [.. GeminiRetryStatusCodes],
        },
    };

    public IChatClient? GetClient() => _client;

    public IChatClient? GetDraftClient() => _draftClient;

    public void Dispose()
    {
        _client?.Dispose();
        _draftClient?.Dispose();
        _draftGemini?.Dispose();
        // Google's IChatClient adapter does not dispose the underlying SDK client.
        _gemini?.Dispose();
    }
}
