using Shop.Domain.Common;

namespace Shop.Application.Carts;

/// <summary>Calculated lines and totals for a customer's cart in one currency.</summary>
public sealed record CartSummaryDto(
    CurrencyCode Currency,
    IReadOnlyList<CartSummaryItemDto> Items,
    decimal Subtotal,
    decimal Savings,
    decimal Total,
    bool CanCheckOut,
    decimal CodeDiscount = 0,
    AppliedDiscountCodeDto? DiscountCode = null,
    DiscountCodeErrorDto? DiscountCodeError = null);
