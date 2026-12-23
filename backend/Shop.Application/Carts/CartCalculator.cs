using Shop.Application.Products;
using Shop.Domain.Common;
using Shop.Domain.DiscountCodes;

namespace Shop.Application.Carts;

/// <summary>
/// Pure cart pricing and stock check, shared by the cart summary and order creation.
/// </summary>
public static class CartCalculator
{
    public static CartSummaryDto Calculate(
        CurrencyCode currency,
        IReadOnlyList<CartItemRequest> items,
        IReadOnlyDictionary<int, ProductCardWithStockDto> productsById,
        string? requestedCode = null, DiscountCode? code = null, DateTimeOffset now = default, int? resellerLevel = null)
    {
        List<CartSummaryItemDto> lines = new(items.Count);
        var subtotal = 0m;
        var savings = 0m;
        var allAvailable = true;

        foreach (var item in items)
        {
            var line = CalculateLine(currency, item, productsById, resellerLevel);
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

        var summary = new CartSummaryDto(currency, lines, subtotal, savings, subtotal - savings, lines.Count > 0 && allAvailable);
        if (string.IsNullOrWhiteSpace(requestedCode))
        {
            return summary;
        }
        var error = code is null ? DiscountCodeError.NotFound : code.Check(now, currency, summary.Total);
        if (error.HasValue)
        {
            return summary with { DiscountCodeError = new(error.Value, error == DiscountCodeError.BelowMinimum ? code?.Minimum(currency) : null) };
        }

        var available = lines.Where(line => line.Status == CartItemStatus.Available)
            .Select(line => new DiscountCodePricing.Line(line.OriginalUnitPrice!.Value, line.UnitPrice!.Value, line.Quantity)).ToArray();
        var pricing = DiscountCodePricing.Calculate(currency, code!, available);
        if (pricing.Error is { } reason)
        {
            return summary with { DiscountCodeError = new(reason, null) };
        }

        var index = 0;
        for (var i = 0; i < lines.Count; i++)
        {
            var line = lines[i];
            if (line.Status != CartItemStatus.Available)
            {
                continue;
            }
            var price = pricing.Prices[index++];
            var total = price.UnitPrice * line.Quantity - price.CodeDiscount;
            lines[i] = line with
            {
                UnitPrice = price.UnitPrice,
                CodeDiscount = price.CodeDiscount,
                TierMinQuantity = price.CodeDiscount > 0 ? null : line.TierMinQuantity,
                ResellerLevel = price.CodeDiscount > 0 ? null : line.ResellerLevel,
                LineTotal = total,
                LineSavings = line.OriginalUnitPrice * line.Quantity - total
            };
        }

        savings = lines.Where(line => line.Status == CartItemStatus.Available).Sum(line => line.LineSavings ?? 0);
        return summary with
        {
            Savings = savings,
            Total = subtotal - savings,
            CodeDiscount = pricing.Amount,
            DiscountCode = new(code!.Code, pricing.Amount)
        };
    }

    /// <summary>
    /// Computes the original price, effective unit price and sale percentage for a fixed-price product card
    /// in the requested currency, regardless of stock. Returns null when the product is quote-only or unpriced.
    /// </summary>
    public static (decimal OriginalUnitPrice, decimal UnitPrice, int DiscountPercent, int? TierMinQuantity, int? ResellerLevel)? PriceFixedProduct(
        CurrencyCode currency, ProductCardWithStockDto entry, int quantity, int? resellerLevel = null)
    {
        ArgumentNullException.ThrowIfNull(entry);
        var card = entry.Card;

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

        var tier = entry.PriceTiers.Where(t => t.CurrencyCode == currency && t.MinQuantity <= quantity)
            .MaxBy(t => t.MinQuantity);
        var reseller = entry.ResellerPrices.SingleOrDefault(price => price.Level == resellerLevel && price.CurrencyCode == currency);
        if (reseller is not null && reseller.Price < unitPrice && (tier is null || reseller.Price < tier.Price))
        {
            return (originalUnitPrice, reseller.Price, 0, null, reseller.Level);
        }
        return tier is not null && tier.Price < unitPrice
            ? (originalUnitPrice, tier.Price, 0, tier.MinQuantity, null)
            : (originalUnitPrice, unitPrice, discountPercent, null, null);
    }

    private static CartSummaryItemDto CalculateLine(
        CurrencyCode currency,
        CartItemRequest item,
        IReadOnlyDictionary<int, ProductCardWithStockDto> productsById, int? resellerLevel)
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

        if (PriceFixedProduct(currency, entry, item.Quantity, resellerLevel) is not var (originalUnitPrice, unitPrice, _, tierMinQuantity, winningLevel))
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
                lineSavings, 0m, tierMinQuantity, winningLevel);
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
            lineSavings, 0m, tierMinQuantity, winningLevel);
    }
}
