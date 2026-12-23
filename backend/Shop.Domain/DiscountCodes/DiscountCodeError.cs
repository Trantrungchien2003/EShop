namespace Shop.Domain.DiscountCodes;

public enum DiscountCodeError
{
    NotFound,
    NotStarted,
    Ended,
    UsedUp,
    BelowMinimum,
    NotForCurrency,
    NotBetter,
}
