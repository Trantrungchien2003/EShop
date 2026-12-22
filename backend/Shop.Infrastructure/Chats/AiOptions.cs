namespace Shop.Infrastructure.Chats;

/// <summary>The <c>Ai</c> settings. The assistant stays off until <see cref="Enabled"/> is true, so nothing is billed by accident.</summary>
public sealed class AiOptions
{
    public const string SectionName = "Ai";

    public bool Enabled { get; set; }

    public string Model { get; set; } = "claude-opus-5-5";

    /// <summary>Kept in user secrets or the environment, never in a committed file. Without it the SDK uses
    /// <c>ANTHROPIC_API_KEY</c> or a profile from <c>ant auth login</c>.</summary>
    public string? ApiKey { get; set; }
}
