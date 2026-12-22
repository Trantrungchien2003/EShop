using Shop.Domain.Common;

namespace Shop.Application.Reports;

/// <summary>One line of an order that was not cancelled, as ordered.</summary>
/// <param name="Name">The product's Vietnamese name today, or the name it was ordered under when it is gone.</param>
public sealed record ReportItemRow(
    int OrderId,
    int ProductId,
    string Sku,
    string Name,
    CurrencyCode Currency,
    int Quantity,
    decimal LineTotal);
