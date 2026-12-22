namespace Shop.Domain.Payments;

public enum OnlinePaymentStatus
{
    /// <summary>The customer was sent to the payment page and the provider has not answered yet.</summary>
    Pending,
    Paid,

    /// <summary>The provider reported that the payment did not go through, for example because the customer cancelled.</summary>
    Failed,
}
