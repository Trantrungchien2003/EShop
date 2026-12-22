namespace Shop.Application.Reports;

/// <summary>A product by the quantity ordered in orders that were not cancelled, with its sales in each currency.</summary>
public sealed record BestSellerDto(
    int ProductId,
    string Sku,
    string Name,
    int Quantity,
    int Orders,
    decimal SalesVnd,
    decimal SalesUsd);
