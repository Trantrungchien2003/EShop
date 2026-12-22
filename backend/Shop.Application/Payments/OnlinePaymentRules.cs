using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Payments;

/// <summary>When an order can be paid online.</summary>
public static class OnlinePaymentRules
{
    /// <summary>
    /// The shipping fee is known only once staff confirm the order, so the customer pays the whole amount due
    /// in one payment after that, and before the order is completed.
    /// </summary>
    public static bool CanPay(Order order, bool vnPayEnabled)
    {
        ArgumentNullException.ThrowIfNull(order);

        return vnPayEnabled
            && order.PaymentMethod == PaymentMethod.VnPay
            && order.CurrencyCode == CurrencyCode.Vnd
            && order.Status is OrderStatus.Confirmed or OrderStatus.Shipping
            && order.ShippingFee is not null
            && order.AmountDue > 0m;
    }
}
