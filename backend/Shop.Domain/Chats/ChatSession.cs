using Shop.Domain.Common;

namespace Shop.Domain.Chats;

/// <summary>A customer's conversation with the assistant. The browser keeps only the id.</summary>
public class ChatSession
{
    public Guid Id { get; set; }

    /// <summary>
    /// The database assigns this number for staff pages, the admin API and emails
    /// so the id stays between the server and the customer's browser.
    /// </summary>
    public int Number { get; set; }

    public Language Language { get; set; }

    public CurrencyCode Currency { get; set; }

    public int UserMessageCount { get; set; }

    /// <summary>Set when the assistant asked staff to take over; the customer then sends their contact details.</summary>
    public ChatHandoffReason? HandoffReason { get; set; }

    public string? HandoffSummary { get; set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public List<ChatMessage> Messages { get; } = [];
}
