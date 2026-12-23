using Shop.Domain.Common;

namespace Shop.Domain.Orders;

public static class OrderCode
{
    public const string Prefix = "ES";
    public const string Alphabet = TrackingCode.Alphabet;
    public const int RandomLength = TrackingCode.RandomLength;

    public static string Create(DateTimeOffset at) => TrackingCode.Create(Prefix, at);

    public static string Normalize(string text) => TrackingCode.Normalize(text);
}
