namespace Shop.Domain.Chats;

/// <summary>Why the assistant passed a conversation to staff.</summary>
public enum ChatHandoffReason
{
    Quote,
    Discount,
    BulkOrder,
    International,
    Complaint,
    Technical,
    Other,
    Repair,
}
