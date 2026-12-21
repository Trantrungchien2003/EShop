namespace Shop.Domain.Common;

public static class Money
{
    public const decimal MaxPrice = 100_000_000_000m;

    /// <summary>Whether a price is above zero and needs no rounding: VND has no decimals, USD has two.</summary>
    public static bool IsValidPrice(CurrencyCode currency, decimal price) =>
        price is > 0 and <= MaxPrice && decimal.Round(price, currency == CurrencyCode.Vnd ? 0 : 2) == price;
}
