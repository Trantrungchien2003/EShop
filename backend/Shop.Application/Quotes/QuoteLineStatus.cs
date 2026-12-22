namespace Shop.Application.Quotes;

/// <summary>Whether a quoted product can be delivered as quoted. Never carries the stock count.</summary>
public enum QuoteLineStatus
{
    InStock,
    NotEnoughStock,
    OutOfStock,
    QuoteOnly,
}
