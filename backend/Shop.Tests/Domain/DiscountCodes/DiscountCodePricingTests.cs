using Shop.Domain.Common;
using Shop.Domain.DiscountCodes;

namespace Shop.Tests.Domain.DiscountCodes;

public class DiscountCodePricingTests
{
    [Fact]
    public void PercentUsesRoundedOriginalPerUnitAndKeepsOwnPriceOnTie()
    {
        var code = new DiscountCode { Kind = DiscountCodeKind.Percent, Percent = 20 };
        var vnd = DiscountCodePricing.Calculate(CurrencyCode.Vnd, code,
            [new(123000, 110000, 2), new(123000, 98000, 1), new(123000, 90000, 1)]);
        Assert.Equal(new DiscountCodePricing.Price(123000, 50000), vnd.Prices[0]);
        Assert.Equal(new DiscountCodePricing.Price(98000, 0), vnd.Prices[1]);
        Assert.Equal(new DiscountCodePricing.Price(90000, 0), vnd.Prices[2]);
        var tied = DiscountCodePricing.Calculate(CurrencyCode.Vnd, code, [new(123000, 98000, 1)]);
        Assert.Equal(DiscountCodeError.NotBetter, tied.Error);
        var usd = DiscountCodePricing.Calculate(CurrencyCode.Usd, code, [new(10.03m, 10.03m, 2)]);
        Assert.Equal(4.02m, usd.Prices[0].CodeDiscount);
    }

    [Fact]
    public void AmountUsesOriginalWeightsAndLastLineTakesRemainder()
    {
        var code = new DiscountCode { Kind = DiscountCodeKind.Amount, AmountVnd = 10, AmountUsd = 1 };
        DiscountCodePricing.Line[] lines = [new(100, 100, 1), new(100, 100, 2)];
        var vnd = DiscountCodePricing.Calculate(CurrencyCode.Vnd, code, lines);
        Assert.Equal(3, vnd.Prices[0].CodeDiscount);
        Assert.Equal(7, vnd.Prices[1].CodeDiscount);
        var usd = DiscountCodePricing.Calculate(CurrencyCode.Usd, code, lines);
        Assert.Equal(0.33m, usd.Prices[0].CodeDiscount);
        Assert.Equal(0.67m, usd.Prices[1].CodeDiscount);
    }

    [Fact]
    public void UnusedShareIsNotTransferredAndDiscountCannotExceedLineValue()
    {
        var code = new DiscountCode { Kind = DiscountCodeKind.Amount, AmountVnd = 100 };
        var prices = DiscountCodePricing.Calculate(CurrencyCode.Vnd, code, [new(100, 50, 1), new(100, 100, 1)]);
        Assert.Equal(0, prices.Prices[0].CodeDiscount);
        Assert.Equal(50, prices.Prices[1].CodeDiscount);
        Assert.Equal(20, DiscountCodePricing.Calculate(CurrencyCode.Vnd, code, [new(10, 10, 2)]).Prices[0].CodeDiscount);
    }
}
