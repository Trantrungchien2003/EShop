using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Carts;

/// <summary>What a customer sends to price and check the items in their cart.</summary>
public sealed record CartSummaryRequest(
    [Required, EnumDataType(typeof(Language))] Language? Language,
    [Required, EnumDataType(typeof(CurrencyCode))] CurrencyCode? Currency,
    [Required, MaxLength(CartService.MaxItems)] CartItemRequest[] Items,
    [MaxLength(30)] string? DiscountCode = null);
