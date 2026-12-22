using Shop.Domain.Common;

namespace Shop.Application.Reports;

/// <summary>Sales in one currency. VND and USD are never added together.</summary>
/// <param name="CompletedTotal">What completed orders came to, shipping included.</param>
/// <param name="CompletedShipping">The shipping fees within <paramref name="CompletedTotal"/>.</param>
/// <param name="OpenTotal">Orders still new, confirmed or shipping; a new order has no shipping fee yet.</param>
/// <param name="Collected">Payments received on orders that were not cancelled.</param>
public sealed record CurrencySalesDto(
    CurrencyCode Currency,
    int CompletedOrders,
    decimal CompletedTotal,
    decimal CompletedShipping,
    int OpenOrders,
    decimal OpenTotal,
    decimal Collected);
