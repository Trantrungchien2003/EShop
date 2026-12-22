using Shop.Domain.Chats;

namespace Shop.Application.Chats;

/// <param name="Summary">What the customer needs, written by the assistant for staff.</param>
public sealed record ChatHandoffDto(ChatHandoffReason Reason, string Summary);
