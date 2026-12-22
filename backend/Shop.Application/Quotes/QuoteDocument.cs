using Shop.Domain.Common;

namespace Shop.Application.Quotes;

/// <summary>Everything a quote shows, calculated by the server.</summary>
/// <param name="Subtotal">Original prices of the products that have one; quote-only products are not included.</param>
/// <param name="SaleEndsAt">The earliest end of the sales applied, or null when no product is on sale.</param>
public sealed record QuoteDocument(
    Language Language,
    CurrencyCode Currency,
    DateTimeOffset CreatedAt,
    string? CustomerName,
    QuoteStore Store,
    IReadOnlyList<QuoteLine> Lines,
    decimal Subtotal,
    decimal Savings,
    decimal Total,
    DateTimeOffset? SaleEndsAt);
