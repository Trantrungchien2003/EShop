using System.ComponentModel.DataAnnotations;
using Shop.Application.Carts;
using Shop.Domain.Common;

namespace Shop.Application.Quotes;

/// <summary>What a customer sends to download a quote for a set of products. Prices always come from the server.</summary>
/// <param name="CustomerName">Optional name or company printed after "To".</param>
public sealed record QuoteRequest(
    [Required, EnumDataType(typeof(Language))] Language? Language,
    [Required, EnumDataType(typeof(CurrencyCode))] CurrencyCode? Currency,
    [Required, MaxLength(CartService.MaxItems)] CartItemRequest[] Items,
    [MaxLength(QuoteService.MaxCustomerNameLength)] string? CustomerName = null);
