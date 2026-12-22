namespace Shop.Application.Payments;

/// <summary>A signed answer from VNPay.</summary>
/// <param name="Amount">In VND (VNPay sends the amount multiplied by 100).</param>
public sealed record VnPayCallback(
    string Reference,
    decimal Amount,
    string ResponseCode,
    string? TransactionStatus,
    string? TransactionNo,
    string? BankCode)
{
    public const string SuccessCode = "00";

    public bool IsSuccessful =>
        ResponseCode == SuccessCode && (TransactionStatus is null || TransactionStatus == SuccessCode);
}
