using Shop.Domain.Chats;
using Shop.Domain.Common;

namespace Shop.Application.Chats;

public sealed record AdminChatDetailDto(
    Guid Id,
    Language Language,
    CurrencyCode Currency,
    ChatHandoffReason? HandoffReason,
    string? HandoffSummary,
    DateTimeOffset CreatedAt,
    IReadOnlyList<AdminChatMessageDto> Messages);
