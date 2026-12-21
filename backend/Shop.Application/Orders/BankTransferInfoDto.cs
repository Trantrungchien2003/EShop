namespace Shop.Application.Orders;

/// <summary>Bank transfer details and VietQR payload for an unpaid VND bank-transfer order.</summary>
public sealed record BankTransferInfoDto(
    string BankName,
    string AccountNumber,
    string AccountName,
    decimal Amount,
    string Content,
    string QrPayload);
