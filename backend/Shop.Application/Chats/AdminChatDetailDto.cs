using Shop.Domain.Chats;
using Shop.Domain.Common;

namespace Shop.Application.Chats;

/// <param name="LeadIds">The quote requests the customer sent from this conversation, newest first.</param>
public sealed record AdminChatDetailDto(
    int Number,
    Language Language,
    CurrencyCode Currency,
    ChatHandoffReason? HandoffReason,
    string? HandoffSummary,
    DateTimeOffset CreatedAt,
    IReadOnlyList<AdminChatMessageDto> Messages,
    IReadOnlyList<int> LeadIds);
