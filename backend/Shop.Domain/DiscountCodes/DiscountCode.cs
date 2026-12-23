using Shop.Domain.Common;

namespace Shop.Domain.DiscountCodes;

public class DiscountCode
{
    public int Id { get; private set; }
    public byte[] Version { get; private set; } = [];
    public string Code { get; set; } = string.Empty;
    public DiscountCodeKind Kind { get; set; }
    public int? Percent { get; set; }
    public decimal? AmountVnd { get; set; }
    public decimal? AmountUsd { get; set; }
    public decimal? MinOrderVnd { get; set; }
    public decimal? MinOrderUsd { get; set; }
    public DateTimeOffset StartAt { get; set; }
    public DateTimeOffset EndAt { get; set; }
    public int? MaxUses { get; set; }
    public int UsedCount { get; private set; }
    public bool IsActive { get; set; }
    public string? Note { get; set; }
    public DateTimeOffset CreatedAt { get; init; }

    public static string Normalize(string? code) => code?.Trim().ToUpperInvariant() ?? string.Empty;

    public decimal? Amount(CurrencyCode currency) => currency == CurrencyCode.Vnd ? AmountVnd : AmountUsd;

    public decimal? Minimum(CurrencyCode currency) => currency == CurrencyCode.Vnd ? MinOrderVnd : MinOrderUsd;

    public DiscountCodeError? Check(DateTimeOffset now, CurrencyCode currency, decimal ownSubtotal)
    {
        if (!IsActive)
        {
            return DiscountCodeError.NotFound;
        }
        if (now < StartAt)
        {
            return DiscountCodeError.NotStarted;
        }
        if (now >= EndAt)
        {
            return DiscountCodeError.Ended;
        }
        if (UsedCount >= MaxUses)
        {
            return DiscountCodeError.UsedUp;
        }
        if (ownSubtotal < Minimum(currency))
        {
            return DiscountCodeError.BelowMinimum;
        }
        if (Kind == DiscountCodeKind.Amount && Amount(currency) is null)
        {
            return DiscountCodeError.NotForCurrency;
        }
        return null;
    }

    public void Use() => UsedCount++;

    public void ReturnUse()
    {
        if (UsedCount > 0)
        {
            UsedCount--;
        }
    }
}
