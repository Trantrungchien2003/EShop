namespace Shop.Application.Chats;

/// <summary>The shop's public contact details for the assistant. Never bank details.</summary>
public sealed record ChatStoreContact(
    string? Name,
    string? Phone,
    string? ZaloPhone,
    string? WhatsAppPhone,
    string? Email,
    string? Address);
