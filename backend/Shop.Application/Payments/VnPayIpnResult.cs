using System.Text.Json.Serialization;

namespace Shop.Application.Payments;

/// <summary>The answer VNPay expects from the IPN address, with its own property names.</summary>
public sealed record VnPayIpnResult(
    [property: JsonPropertyName("RspCode")] string RspCode,
    [property: JsonPropertyName("Message")] string Message)
{
    public static readonly VnPayIpnResult Confirmed = new("00", "Confirm Success");

    public static readonly VnPayIpnResult OrderNotFound = new("01", "Order not found");

    public static readonly VnPayIpnResult AlreadyConfirmed = new("02", "Order already confirmed");

    public static readonly VnPayIpnResult InvalidAmount = new("04", "invalid amount");

    public static readonly VnPayIpnResult InvalidSignature = new("97", "Invalid signature");

    public static readonly VnPayIpnResult UnknownError = new("99", "Unknow error");
}
