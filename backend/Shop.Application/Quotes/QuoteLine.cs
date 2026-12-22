namespace Shop.Application.Quotes;

/// <summary>One product on a quote. Prices are null for a quote-only product, whose price staff agree with the customer.</summary>
public sealed record QuoteLine(
    string Sku,
    string Name,
    int Quantity,
    QuoteLineStatus Status,
    decimal? OriginalUnitPrice,
    decimal? UnitPrice,
    int DiscountPercent,
    decimal? LineTotal);
