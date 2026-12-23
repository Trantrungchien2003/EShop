using Shop.Application.Carts;
using Shop.Domain.Common;

namespace Shop.Application.Orders;

/// <summary>An order cannot be placed because item availability or prices changed. The API answers 409.</summary>
public class OrderRejectedException : Exception
{
    private static readonly CartSummaryDto _emptyCart = new(CurrencyCode.Vnd, [], 0m, 0m, 0m, false);

    public OrderRejectedException()
        : this(OrderRejectionReason.ItemsUnavailable, _emptyCart)
    {
    }

    public OrderRejectedException(string message)
        : base(message)
    {
    }

    public OrderRejectedException(string message, Exception innerException)
        : base(message, innerException)
    {
    }

    public OrderRejectedException(OrderRejectionReason reason, CartSummaryDto cart)
        : base(reason switch
        {
            OrderRejectionReason.DiscountCode => "The discount code no longer applies.",
            OrderRejectionReason.PriceChanged => "The order total changed. Review the updated cart and try again.",
            _ => "One or more items are no longer available."
        })
    {
        Reason = reason;
        Cart = cart;
    }

    public OrderRejectionReason Reason { get; }

    public CartSummaryDto Cart { get; } = _emptyCart;
}
