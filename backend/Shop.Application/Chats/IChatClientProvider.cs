using Microsoft.Extensions.AI;

namespace Shop.Application.Chats;

/// <summary>Gives the AI client, or null when the assistant is turned off in the settings.</summary>
public interface IChatClientProvider
{
    IChatClient? GetClient();

    /// <summary>Single call without tools or SDK retries. Drafts share one retry across parsing and HTTP failures.</summary>
    IChatClient? GetDraftClient() => GetClient();
}
