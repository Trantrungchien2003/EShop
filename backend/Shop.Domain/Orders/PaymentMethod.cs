namespace Shop.Domain.Orders;

public enum PaymentMethod
{
    CashOnDelivery,
    BankTransfer,

    /// <summary>Paid online through VNPay once staff have confirmed the order and its shipping fee.</summary>
    VnPay,
}
