using Shop.Domain.DiscountCodes;

namespace Shop.Application.Carts;

public sealed record DiscountCodeErrorDto(DiscountCodeError Reason, decimal? Minimum);
