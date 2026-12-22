namespace Shop.Application.Quotes;

/// <summary>The store details printed at the top of a quote, in the quote's language. Never includes bank details.</summary>
public sealed record QuoteStore(
    string? Name,
    string? Address,
    string? Phone,
    string? Email,
    string? TaxCode);
