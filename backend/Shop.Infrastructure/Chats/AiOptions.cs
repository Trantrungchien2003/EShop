namespace Shop.Infrastructure.Chats;

/// <summary>The <c>Ai</c> settings. The assistant stays off until <see cref="Enabled"/> is true, so nothing is billed by accident.</summary>
public sealed class AiOptions
{
    public const string SectionName = "Ai";

    public const string DefaultAnthropicModel = "claude-opus-5-5";

    /// <summary>
    /// Flash-Lite, because on the free tier the larger Flash models were often too busy (503) or took longer than
    /// a customer waits (<see cref="AiChatClientProvider.ReplyTimeout"/>); Flash-Lite answered in a few seconds.
    /// </summary>
    public const string DefaultGeminiModel = "gemini-flash-lite-latest";

    public bool Enabled { get; set; }

    public AiProvider Provider { get; set; } = AiProvider.Anthropic;

    public string? Model { get; set; }

    public string EffectiveModel => !string.IsNullOrWhiteSpace(Model)
        ? Model
        : Provider switch
        {
            AiProvider.Anthropic => DefaultAnthropicModel,
            AiProvider.Gemini => DefaultGeminiModel,
            _ => throw new InvalidOperationException($"Unknown AI provider: {Provider}."),
        };

    /// <summary>Kept in user secrets or the environment, never in a committed file. Without it the Anthropic SDK
    /// uses <c>ANTHROPIC_API_KEY</c> or a profile from <c>ant auth login</c>. The Google SDK checks
    /// <c>GOOGLE_API_KEY</c> first, then <c>GEMINI_API_KEY</c>.</summary>
    public string? ApiKey { get; set; }
}
