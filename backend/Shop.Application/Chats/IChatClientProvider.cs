using Microsoft.Extensions.AI;

namespace Shop.Application.Chats;

/// <summary>Gives the AI client, or null when the assistant is turned off in the settings.</summary>
public interface IChatClientProvider
{
    IChatClient? GetClient();
}
