using Shop.Domain.Chats;

namespace Shop.Application.Customers;

public sealed record CustomerChatDto(int Number, DateTimeOffset CreatedAt, ChatHandoffReason? HandoffReason);
