using Shop.Application.Products;
using Shop.Domain.Common;

namespace Shop.Application.Carts;

/// <summary>
/// Pure cart pricing and stock check, shared by the cart summary and order creation.
/// </summary>
public static class CartCalculator
{
    public static CartSummaryDto Calculate(
        CurrencyCode currency,
        IReadOnlyList<CartItemRequest> items,
        IReadOnlyDictionary<int, ProductCardWithStockDto> productsById)
    {
        List<CartSummaryItemDto> lines = new(items.Count);
        var subtotal = 0m;
        var savings = 0m;
        var allAvailable = true;

        foreach (var item in items)
        {
            var line = CalculateLine(currency, item, productsById);
            lines.Add(line);

            if (line.Status == CartItemStatus.Available)
            {
                subtotal += line.OriginalUnitPrice!.Value * line.Quantity;
                savings += line.LineSavings!.Value;
            }
            else
            {
                allAvailable = false;
            }
        }

        var total = subtotal - savings;
        var canCheckOut = lines.Count > 0 && allAvailable;
        return new(currency, lines, subtotal, savings, total, canCheckOut);
    }

    /// <summary>
    /// Computes the original price, effective unit price and sale percentage for a fixed-price product card
    /// in the requested currency, regardless of stock. Returns null when the product is quote-only or unpriced.
    /// </summary>
    public static (decimal OriginalUnitPrice, decimal UnitPrice, int DiscountPercent)? PriceFixedProduct(
        CurrencyCode currency, ProductCardDto card)
    {
        ArgumentNullException.ThrowIfNull(card);

        if (card.IsQuoteOnly)
        {
            return null;
        }

        var originalPrice = currency == CurrencyCode.Vnd ? card.PriceVnd : card.PriceUsd;
        if (originalPrice is not { } originalUnitPrice)
        {
            return null;
        }

        var salePrice = card.Sale is null
            ? (decimal?)null
            : currency == CurrencyCode.Vnd ? card.Sale.PriceVnd : card.Sale.PriceUsd;
        var hasDiscount = salePrice is { } discounted && discounted < originalUnitPrice;
        var unitPrice = hasDiscount ? salePrice!.Value : originalUnitPrice;
        var discountPercent = hasDiscount && card.Sale is { } sale ? sale.Percent : 0;

        return (originalUnitPrice, unitPrice, discountPercent);
    }

    private static CartSummaryItemDto CalculateLine(
        CurrencyCode currency,
        CartItemRequest item,
        IReadOnlyDictionary<int, ProductCardWithStockDto> productsById)
    {
        if (!productsById.TryGetValue(item.ProductId, out var entry))
        {
            return new(
                item.ProductId,
                Product: null,
                item.Quantity,
                CartItemStatus.Unavailable,
                MaxQuantity: null,
                UnitPrice: null,
                OriginalUnitPrice: null,
                LineTotal: null,
                LineSavings: null);
        }

        var card = entry.Card;
        if (card.IsQuoteOnly)
        {
            return new(
                item.ProductId,
                card,
                item.Quantity,
                CartItemStatus.QuoteOnly,
                MaxQuantity: null,
                UnitPrice: null,
                OriginalUnitPrice: null,
                LineTotal: null,
                LineSavings: null);
        }

        if (PriceFixedProduct(currency, card) is not var (originalUnitPrice, unitPrice, _))
        {
            return new(
                item.ProductId,
                Product: null,
                item.Quantity,
                CartItemStatus.Unavailable,
                MaxQuantity: null,
                UnitPrice: null,
                OriginalUnitPrice: null,
                LineTotal: null,
                LineSavings: null);
        }

        if (entry.Stock <= 0)
        {
            return new(
                item.ProductId,
                card,
                item.Quantity,
                CartItemStatus.OutOfStock,
                MaxQuantity: null,
                UnitPrice: null,
                OriginalUnitPrice: null,
                LineTotal: null,
                LineSavings: null);
        }

        var lineTotal = unitPrice * item.Quantity;
        var lineSavings = (originalUnitPrice - unitPrice) * item.Quantity;

        if (entry.Stock < item.Quantity)
        {
            return new(
                item.ProductId,
                card,
                item.Quantity,
                CartItemStatus.NotEnoughStock,
                MaxQuantity: entry.Stock,
                unitPrice,
                originalUnitPrice,
                lineTotal,
                lineSavings);
        }

        return new(
            item.ProductId,
            card,
            item.Quantity,
            CartItemStatus.Available,
            MaxQuantity: null,
            unitPrice,
            originalUnitPrice,
            lineTotal,
            lineSavings);
    }
}
