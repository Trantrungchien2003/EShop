using Shop.Application.Products;

namespace Shop.Application.Chats;

/// <param name="Products">Products the assistant looked up for this answer, as cards with current prices.</param>
/// <param name="Handoff">Set when staff should take over: the window shows the contact form.</param>
/// <param name="RemainingMessages">How many more messages the customer may send in this conversation.</param>
public sealed record ChatReplyDto(
    Guid SessionId,
    string Reply,
    IReadOnlyList<ProductCardDto> Products,
    ChatHandoffDto? Handoff,
    int RemainingMessages);
