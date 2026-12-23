using Shop.Domain.Common;
using Shop.Domain.DiscountCodes;

namespace Shop.Tests.Domain.DiscountCodes;

public class DiscountCodeTests
{
    [Fact]
    public void CheckUsesHalfOpenWindowOwnSubtotalAndRemainingUses()
    {
        var now = DateTimeOffset.UtcNow;
        var code = new DiscountCode
        {
            Kind = DiscountCodeKind.Amount,
            AmountUsd = 5,
            MinOrderUsd = 10,
            StartAt = now,
            EndAt = now.AddDays(1),
            MaxUses = 1
        };
        Assert.Equal("ABC-1", DiscountCode.Normalize(" abc-1 "));
        Assert.Equal(DiscountCodeError.NotFound, code.Check(now, CurrencyCode.Usd, 10));
        code.IsActive = true;
        Assert.Equal(DiscountCodeError.NotStarted, code.Check(now.AddTicks(-1), CurrencyCode.Usd, 10));
        Assert.Equal(DiscountCodeError.Ended, code.Check(code.EndAt, CurrencyCode.Usd, 10));
        Assert.Equal(DiscountCodeError.NotForCurrency, code.Check(now, CurrencyCode.Vnd, 100000));
        Assert.Equal(DiscountCodeError.BelowMinimum, code.Check(now, CurrencyCode.Usd, 9.99m));
        Assert.Null(code.Check(now, CurrencyCode.Usd, 10));
        code.Use();
        Assert.Equal(DiscountCodeError.UsedUp, code.Check(now, CurrencyCode.Usd, 10));
        code.ReturnUse();
        Assert.Null(code.Check(now, CurrencyCode.Usd, 10));
    }
}
