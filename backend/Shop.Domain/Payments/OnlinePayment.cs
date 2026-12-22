using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Domain.Payments;

/// <summary>
/// One attempt to pay an order online. A customer may try several times; each attempt has its own reference
/// and keeps the amount it asked for, which the provider's answer must match.
/// </summary>
public class OnlinePayment
{
    public const int MaxReferenceLength = 40;

    public int Id { get; private set; }

    public byte[] Version { get; private set; } = [];

    public required int OrderId { get; init; }

    public Order? Order { get; private set; }

    public required PaymentProvider Provider { get; init; }

    /// <summary>The reference sent to the provider (VNPay's <c>vnp_TxnRef</c>), unique across all attempts.</summary>
    public required string Reference { get; init; }

    public required decimal Amount { get; init; }

    public required CurrencyCode CurrencyCode { get; init; }

    public OnlinePaymentStatus Status { get; private set; } = OnlinePaymentStatus.Pending;

    /// <summary>The provider's result code, such as VNPay's <c>vnp_ResponseCode</c>.</summary>
    public string? ResponseCode { get; private set; }

    /// <summary>The provider's transaction number, which staff quote when they ask the provider about a payment.</summary>
    public string? TransactionNo { get; private set; }

    public string? BankCode { get; private set; }

    public required DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset? CompletedAt { get; private set; }

    /// <summary>Records a successful payment and adds the amount to the order.</summary>
    public void MarkPaid(Order order, string? transactionNo, string? bankCode, string responseCode, DateTimeOffset at)
    {
        ArgumentNullException.ThrowIfNull(order);
        RequirePending();
        if (order.Id != OrderId)
        {
            throw new ArgumentException("The payment belongs to another order.", nameof(order));
        }

        Status = OnlinePaymentStatus.Paid;
        ResponseCode = responseCode;
        TransactionNo = transactionNo;
        BankCode = bankCode;
        CompletedAt = at;
        order.RecordOnlinePayment(Amount, $"{Provider} {transactionNo}".TrimEnd(), at);
    }

    public void MarkFailed(string responseCode, DateTimeOffset at)
    {
        RequirePending();
        Status = OnlinePaymentStatus.Failed;
        ResponseCode = responseCode;
        CompletedAt = at;
    }

    private void RequirePending()
    {
        if (Status != OnlinePaymentStatus.Pending)
        {
            throw new InvalidOperationException("The payment has already been completed.");
        }
    }
}
