using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Chats;

/// <param name="SessionId">The id from the previous answer; null starts a new conversation.</param>
public sealed record SendChatMessageRequest(
    Guid? SessionId,
    [Required, EnumDataType(typeof(Language))] Language? Language,
    [Required, EnumDataType(typeof(CurrencyCode))] CurrencyCode? Currency,
    [Required, MaxLength(ChatService.MaxMessageLength)] string? Message);
