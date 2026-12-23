namespace Shop.Application.Customers;

public sealed record CustomerProfileDto(string? Phone, string? Email, IReadOnlyList<string> Names,
 CustomerAccountDto? Account, IReadOnlyList<CustomerOrderDto> Orders, IReadOnlyList<CustomerLeadDto> Leads,
 IReadOnlyList<CustomerChatDto> Chats, IReadOnlyList<string> RelatedPhones, IReadOnlyList<string> RelatedEmails,
 IReadOnlyList<ProfileNoteDto> Notes);
