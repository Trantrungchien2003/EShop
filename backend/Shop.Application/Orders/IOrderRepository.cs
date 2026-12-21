using Shop.Domain.Orders;

namespace Shop.Application.Orders;

public interface IOrderRepository
{
    Task<Order?> FindByRequestIdAsync(Guid requestId, CancellationToken cancellationToken);

    Task<Order?> FindByCodeAndPhoneAsync(string code, string phone, CancellationToken cancellationToken);

    /// <summary>Saves the order, or detaches its entities and returns false when a unique key already exists.</summary>
    Task<bool> TryAddAsync(Order order, CancellationToken cancellationToken);
}
