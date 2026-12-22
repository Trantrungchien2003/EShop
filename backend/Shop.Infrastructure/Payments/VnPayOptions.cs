namespace Shop.Infrastructure.Payments;

/// <summary>
/// The merchant account VNPay sends by email after registration (sandbox: https://pay.vnpaytest.vn/dev-registration).
/// Keep <see cref="HashSecret"/> in user secrets or the environment, never in a committed file.
/// </summary>
public sealed class VnPayOptions
{
    public const string SectionName = "VnPay";

    public const string SandboxPaymentUrl = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";

    /// <summary><c>vnp_TmnCode</c>: the 8-character terminal code.</summary>
    public string TmnCode { get; set; } = string.Empty;

    public string HashSecret { get; set; } = string.Empty;

    /// <summary>The sandbox until the shop signs a contract with VNPay.</summary>
    public string PaymentUrl { get; set; } = SandboxPaymentUrl;

    /// <summary>The customer page VNPay sends the customer back to; <c>{lang}</c> becomes vi or en.</summary>
    public string ReturnPath { get; set; } = "/{lang}/payment-result";
}
