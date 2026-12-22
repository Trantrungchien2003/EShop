using Shop.Domain.Chats;

namespace Shop.Application.Chats;

public sealed record AdminChatMessageDto(ChatRole Role, string Content, DateTimeOffset CreatedAt);
