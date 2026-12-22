namespace Shop.Domain.Chats;

/// <summary>One message in a conversation with the assistant: the customer's text or the assistant's answer.</summary>
public class ChatMessage
{
    public long Id { get; set; }

    public Guid SessionId { get; set; }

    public ChatRole Role { get; set; }

    public string Content { get; set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; set; }
}
