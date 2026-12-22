using Shop.Domain.Payments;

namespace Shop.Application.Payments;

public interface IOnlinePaymentRepository
{
    /// <summary>Saves the payment, or detaches it and returns false when its reference is already taken.</summary>
    Task<bool> TryAddAsync(OnlinePayment payment, CancellationToken cancellationToken);

    /// <summary>Loads the tracked payment with its tracked order.</summary>
    Task<OnlinePayment?> FindByReferenceForUpdateAsync(string reference, CancellationToken cancellationToken);

    /// <exception cref="Common.OutdatedVersionException">The payment or the order changed at the same moment.</exception>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
