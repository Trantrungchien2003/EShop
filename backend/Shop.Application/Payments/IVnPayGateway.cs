namespace Shop.Application.Payments;

/// <summary>Builds VNPay payment links and checks VNPay's signed answers.</summary>
public interface IVnPayGateway
{
    /// <summary>False until the merchant code and secret are configured.</summary>
    bool IsEnabled { get; }

    string CreatePaymentUrl(VnPayPaymentRequest request);

    /// <summary>
    /// Reads the parameters VNPay sent to the return page or the IPN address.
    /// </summary>
    /// <returns>Null when the signature or the merchant code does not match, or a required field is missing.</returns>
    VnPayCallback? ReadCallback(IEnumerable<KeyValuePair<string, string>> parameters);
}
