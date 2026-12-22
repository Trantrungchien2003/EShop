namespace Shop.Application.Chats;

/// <summary>The assistant is turned off or its provider failed; the customer gets the contact options instead.</summary>
public sealed class ChatUnavailableException : Exception
{
    public ChatUnavailableException()
    {
    }

    public ChatUnavailableException(string message)
        : base(message)
    {
    }

    public ChatUnavailableException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
