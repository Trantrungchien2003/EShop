using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Reports;

/// <summary>What a report needs of one order.</summary>
public sealed record ReportOrderRow(
    DateTimeOffset CreatedAt,
    OrderStatus Status,
    CurrencyCode Currency,
    decimal Total,
    decimal? ShippingFee,
    decimal PaidAmount);
