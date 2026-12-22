using Shop.Domain.Chats;
using Shop.Domain.Common;

namespace Shop.Application.Chats;

/// <param name="FirstMessage">The customer's first message, shortened.</param>
public sealed record AdminChatSummaryDto(
    Guid Id,
    Language Language,
    CurrencyCode Currency,
    int UserMessageCount,
    ChatHandoffReason? HandoffReason,
    string? FirstMessage,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);
