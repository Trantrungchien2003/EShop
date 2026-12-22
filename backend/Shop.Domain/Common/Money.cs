namespace Shop.Domain.Common;

public static class Money
{
    public const decimal MaxPrice = 100_000_000_000m;

    /// <summary>Whether a price is above zero and needs no rounding: VND has no decimals, USD has two.</summary>
    public static bool IsValidPrice(CurrencyCode currency, decimal price) =>
        price > 0m && IsValidAmount(currency, price);

    /// <summary>Whether an amount is zero or more and needs no rounding: VND has no decimals, USD has two.</summary>
    public static bool IsValidAmount(CurrencyCode currency, decimal amount) =>
        amount is >= 0m and <= MaxPrice && decimal.Round(amount, currency == CurrencyCode.Vnd ? 0 : 2) == amount;
}
