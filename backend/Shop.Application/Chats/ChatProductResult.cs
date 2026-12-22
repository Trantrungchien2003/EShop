namespace Shop.Application.Chats;

/// <summary>A product as the assistant sees it. Prices are already formatted in the conversation's currency.</summary>
/// <param name="Price">What the customer pays now; null for a quote-only product.</param>
/// <param name="OriginalPrice">The price before the sale, only while a sale runs.</param>
public sealed record ChatProductResult(
    string Slug,
    string Sku,
    string Name,
    string? Price,
    string? OriginalPrice,
    int? SalePercent,
    DateTimeOffset? SaleEndsAt,
    bool QuoteOnly,
    bool InStock,
    string Path);
