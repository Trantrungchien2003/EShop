using Shop.Domain.Common;

namespace Shop.Application.Payments;

/// <param name="OrderInfo">ASCII text without accents or special characters, as VNPay requires.</param>
public sealed record VnPayPaymentRequest(
    string Reference,
    decimal Amount,
    string OrderInfo,
    Language Language,
    string IpAddress,
    DateTimeOffset CreatedAt,
    DateTimeOffset ExpiresAt);
