namespace Shop.Application.Payments;

public enum VnPayReturnStatus
{
    Paid,
    Failed,

    /// <summary>The order changed at the same moment; reloading the page records the answer.</summary>
    Pending,

    /// <summary>The address was not signed by VNPay or names no payment of this shop.</summary>
    Invalid,
}
