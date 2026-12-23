using Shop.Application.Carts;
using Shop.Application.Products;
using Shop.Domain.Common;

namespace Shop.Application.Quotes;

/// <summary>
/// Prices a quote with the cart's unit prices (<see cref="CartCalculator.PriceFixedProduct"/>). Unlike a cart, a
/// product out of stock keeps its price, because a quote is not an order; its line only says so.
/// </summary>
public static class QuoteCalculator
{
    /// <param name="productsById">Visible products; ids missing here are left out of the quote.</param>
    public static QuoteDocument Calculate(
        Language language,
        CurrencyCode currency,
        DateTimeOffset createdAt,
        string? customerName,
        QuoteStore store,
        IReadOnlyList<CartItemRequest> items,
        IReadOnlyDictionary<int, ProductCardWithStockDto> productsById)
    {
        ArgumentNullException.ThrowIfNull(items);
        ArgumentNullException.ThrowIfNull(productsById);

        List<QuoteLine> lines = new(items.Count);
        var subtotal = 0m;
        var savings = 0m;
        DateTimeOffset? saleEndsAt = null;

        foreach (var item in items)
        {
            if (!productsById.TryGetValue(item.ProductId, out var entry))
            {
                continue;
            }

            var card = entry.Card;

            // A product without a price in this currency is quoted by staff, like a quote-only one.
            if (CartCalculator.PriceFixedProduct(currency, entry, item.Quantity, null) is not var (originalUnitPrice, unitPrice, discountPercent, _, _))
            {
                lines.Add(new(card.Sku, card.Name, item.Quantity, QuoteLineStatus.QuoteOnly, null, null, 0, null));
                continue;
            }

            var status = entry.Stock <= 0
                ? QuoteLineStatus.OutOfStock
                : entry.Stock < item.Quantity ? QuoteLineStatus.NotEnoughStock : QuoteLineStatus.InStock;
            var lineTotal = unitPrice * item.Quantity;

            lines.Add(new(
                card.Sku,
                card.Name,
                item.Quantity,
                status,
                originalUnitPrice,
                unitPrice,
                discountPercent,
                lineTotal));

            subtotal += originalUnitPrice * item.Quantity;
            savings += (originalUnitPrice - unitPrice) * item.Quantity;

            if (discountPercent > 0 && card.Sale is { } sale && (saleEndsAt is null || sale.EndAt < saleEndsAt))
            {
                saleEndsAt = sale.EndAt;
            }
        }

        return new(
            language,
            currency,
            createdAt,
            customerName,
            store,
            lines,
            subtotal,
            savings,
            subtotal - savings,
            saleEndsAt);
    }
}
