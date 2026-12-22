namespace Shop.Application.Chats;

/// <summary>The conversation reached <see cref="ChatService.MaxUserMessages"/> messages.</summary>
public sealed class ChatLimitReachedException : Exception
{
    public ChatLimitReachedException()
        : base("The conversation reached its message limit.")
    {
    }

    public ChatLimitReachedException(string message)
        : base(message)
    {
    }

    public ChatLimitReachedException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
