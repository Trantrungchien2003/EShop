using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Domain.DiscountCodes;

public static class DiscountCodePricing
{
    public readonly record struct Line(decimal Original, decimal Own, int Quantity)
    {
        public decimal Value => Original * Quantity;
    }

    public readonly record struct Price(decimal UnitPrice, decimal CodeDiscount);

    public sealed record Result(Price[] Prices, decimal Amount)
    {
        public DiscountCodeError? Error => Amount == 0 ? DiscountCodeError.NotBetter : null;
    }

    public static Result Calculate(CurrencyCode currency, DiscountCode code, IReadOnlyList<Line> lines)
    {
        ArgumentNullException.ThrowIfNull(code);
        ArgumentNullException.ThrowIfNull(lines);
        var total = lines.Sum(line => line.Value);
        var amount = Math.Min(code.Amount(currency) ?? 0m, total);
        var remaining = amount;
        var prices = new Price[lines.Count];
        for (var i = 0; i < lines.Count; i++)
        {
            var line = lines[i];
            decimal share;
            if (code.Kind == DiscountCodeKind.Percent)
            {
                var unit = SalePrice.Calculate(currency, line.Original, code.Percent!.Value);
                share = (line.Original - unit) * line.Quantity;
            }
            else
            {
                share = i == lines.Count - 1 || total == 0 ? remaining
                    : decimal.Round(amount * line.Value / total, currency == CurrencyCode.Vnd ? 0 : 2, MidpointRounding.ToZero);
                remaining -= share;
            }

            share = Math.Min(share, line.Value);
            prices[i] = line.Value - share < line.Own * line.Quantity
                ? new(line.Original, share) : new(line.Own, 0m);
        }

        return new(prices, prices.Sum(price => price.CodeDiscount));
    }
}
