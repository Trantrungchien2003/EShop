using Shop.Application.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Domain.Products;

namespace Shop.Application.Orders;

public interface IOrderRepository
{
    Task<Order?> FindByRequestIdAsync(Guid requestId, CancellationToken cancellationToken);

    Task<Order?> FindByCodeAndPhoneAsync(string code, string phone, CancellationToken cancellationToken);

    Task<Order?> FindByCodeForCustomerAsync(string code, int customerId, CancellationToken cancellationToken);

    /// <summary>The customer's orders, newest first.</summary>
    Task<IReadOnlyList<CustomerOrderSummaryDto>> ListForCustomerAsync(
        int customerId, int limit, CancellationToken cancellationToken);

    /// <summary>Saves the order, or detaches its entities and returns false when a unique key already exists.</summary>
    Task<bool> TryAddAsync(Order order, CancellationToken cancellationToken);

    /// <summary>
    /// Converts the lead and saves the order in a single SaveChanges.
    /// Detaches the order entities and returns false when a unique key already exists.
    /// </summary>
    /// <exception cref="OutdatedVersionException">The lead changed after it was opened.</exception>
    Task<bool> TryAddFromLeadAsync(
        Order order, Lead lead, byte[] leadVersion, CancellationToken cancellationToken);

    Task<bool> HasActiveOrderForLeadAsync(int leadId, CancellationToken cancellationToken);

    Task<PagedResult<AdminOrderSummaryDto>> SearchAsync(
        AdminOrderQuery query, CancellationToken cancellationToken);

    Task<OrderCountsDto> GetCountsAsync(CancellationToken cancellationToken);

    Task<AdminOrderDetailDto?> GetDetailAsync(int id, CancellationToken cancellationToken);

    /// <summary>Loads the tracked order with its items for status, fee, payment or note updates.</summary>
    Task<Order?> FindForUpdateAsync(int id, CancellationToken cancellationToken);

    /// <summary>Also load each line's product and assigned serials for assignment, shipping and cancellation.</summary>
    Task<Order?> FindForSerialUpdateAsync(int id, CancellationToken cancellationToken);

    /// <summary>Loads tracked products for the given ids, ordered ascending by id.</summary>
    Task<IReadOnlyList<Product>> FindProductsForUpdateAsync(
        IReadOnlyCollection<int> productIds, CancellationToken cancellationToken);

    void RequireVersion(Order order, byte[] version);

    /// <exception cref="OutdatedVersionException">The order changed after it was opened.</exception>
    /// <exception cref="ProductConcurrencyException">A product changed while updating stock.</exception>
    Task SaveOrderChangesAsync(CancellationToken cancellationToken);

    /// <summary>Clears tracked entities before retrying after a product concurrency conflict.</summary>
    void ClearTrackedChanges();
}
