using Shop.Domain.Chats;
using Shop.Domain.Common;

namespace Shop.Application.Chats;

/// <param name="FirstMessage">The customer's first message, shortened.</param>
/// <param name="LeadId">The newest quote request the customer sent from this conversation, if any.</param>
public sealed record AdminChatSummaryDto(
    int Number,
    Language Language,
    CurrencyCode Currency,
    int UserMessageCount,
    ChatHandoffReason? HandoffReason,
    string? FirstMessage,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    int? LeadId);
