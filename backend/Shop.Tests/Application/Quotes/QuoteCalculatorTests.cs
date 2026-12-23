using Shop.Application.Carts;
using Shop.Application.Products;
using Shop.Application.Quotes;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Tests.Application.Quotes;

public class QuoteCalculatorTests
{
    private static readonly DateTimeOffset _createdAt = new(2026, 12, 22, 6, 30, 0, TimeSpan.Zero);

    private static readonly QuoteStore _store = new("Shop", "Address", "0912345678", "shop@example.com", null);

    [Fact]
    public void PdfQuoteUsesCartTierInsteadOfSale()
    {
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, 10, 100000, 20, salePercent: 10) with { PriceTiers = [new(CurrencyCode.Vnd, 3, 75000)] }
        };
        CartItemRequest[] items = [new(1, 4)];
        var quote = Calculate(CurrencyCode.Vnd, products, items);
        var cart = CartCalculator.Calculate(CurrencyCode.Vnd, items, products);
        Assert.Equal(300000, quote.Total);
        Assert.Equal(cart.Total, quote.Total);
        Assert.Equal(0, Assert.Single(quote.Lines).DiscountPercent);
        Assert.Null(quote.SaleEndsAt);
    }

    [Fact]
    public void PricesSaleAndRegularLinesLikeTheCart()
    {
        var saleEnd = new DateTimeOffset(2027, 1, 5, 17, 0, 0, TimeSpan.Zero);
        var salePrice = SalePrice.Calculate(CurrencyCode.Vnd, 1_290_000m, 15);
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, stock: 10, priceVnd: 1_290_000m, priceUsd: 52m, salePercent: 15, saleEnd: saleEnd),
            [2] = Product(2, stock: 5, priceVnd: 450_000m, priceUsd: 18m),
        };

        var quote = Calculate(CurrencyCode.Vnd, products, new(1, 2), new(2, 3));

        Assert.Equal(2, quote.Lines.Count);
        var first = quote.Lines[0];
        Assert.Equal(QuoteLineStatus.InStock, first.Status);
        Assert.Equal("SKU-1", first.Sku);
        Assert.Equal(1_290_000m, first.OriginalUnitPrice);
        Assert.Equal(salePrice, first.UnitPrice);
        Assert.Equal(15, first.DiscountPercent);
        Assert.Equal(salePrice * 2, first.LineTotal);

        var second = quote.Lines[1];
        Assert.Equal(450_000m, second.UnitPrice);
        Assert.Equal(0, second.DiscountPercent);
        Assert.Equal(1_350_000m, second.LineTotal);

        Assert.Equal((1_290_000m * 2) + 1_350_000m, quote.Subtotal);
        Assert.Equal((1_290_000m - salePrice) * 2, quote.Savings);
        Assert.Equal((salePrice * 2) + 1_350_000m, quote.Total);
        Assert.Equal(saleEnd, quote.SaleEndsAt);
    }

    [Fact]
    public void KeepsThePriceOfProductsOutOfStockAndSaysSo()
    {
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, stock: 0, priceVnd: 100_000m, priceUsd: 4m),
            [2] = Product(2, stock: 2, priceVnd: 200_000m, priceUsd: 8m),
        };

        var quote = Calculate(CurrencyCode.Usd, products, new(1, 1), new(2, 3));

        Assert.Equal(QuoteLineStatus.OutOfStock, quote.Lines[0].Status);
        Assert.Equal(4m, quote.Lines[0].LineTotal);
        Assert.Equal(QuoteLineStatus.NotEnoughStock, quote.Lines[1].Status);
        Assert.Equal(24m, quote.Lines[1].LineTotal);
        Assert.Equal(28m, quote.Total);
        Assert.Null(quote.SaleEndsAt);
    }

    [Fact]
    public void LeavesQuoteOnlyProductsOutOfTheTotalAndSkipsHiddenOnes()
    {
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, stock: 10, isQuoteOnly: true),
            [2] = Product(2, stock: 10, priceVnd: 300_000m, priceUsd: 12m),
        };

        var quote = Calculate(CurrencyCode.Vnd, products, new(1, 4), new(99, 1), new(2, 1));

        Assert.Equal(2, quote.Lines.Count);
        var quoteOnly = quote.Lines[0];
        Assert.Equal(QuoteLineStatus.QuoteOnly, quoteOnly.Status);
        Assert.Equal(4, quoteOnly.Quantity);
        Assert.Null(quoteOnly.UnitPrice);
        Assert.Null(quoteOnly.LineTotal);
        Assert.Equal(300_000m, quote.Total);
    }

    [Fact]
    public void TreatsAProductWithoutAPriceInTheCurrencyAsQuoteOnly()
    {
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, stock: 10, priceVnd: 300_000m, priceUsd: null),
        };

        var quote = Calculate(CurrencyCode.Usd, products, new CartItemRequest(1, 1));

        Assert.Equal(QuoteLineStatus.QuoteOnly, Assert.Single(quote.Lines).Status);
        Assert.Equal(0m, quote.Total);
    }

    [Fact]
    public void TakesTheEarliestEndOfTheSalesApplied()
    {
        var early = new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero);
        var late = early.AddDays(10);
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, stock: 10, priceVnd: 1_000_000m, priceUsd: 40m, salePercent: 10, saleEnd: late),
            [2] = Product(2, stock: 10, priceVnd: 1_000_000m, priceUsd: 40m, salePercent: 20, saleEnd: early),
        };

        var quote = Calculate(CurrencyCode.Vnd, products, new(1, 1), new(2, 1));

        Assert.Equal(early, quote.SaleEndsAt);
    }

    private static QuoteDocument Calculate(
        CurrencyCode currency,
        Dictionary<int, ProductCardWithStockDto> products,
        params CartItemRequest[] items) =>
        QuoteCalculator.Calculate(Language.Vi, currency, _createdAt, null, _store, items, products);

    private static ProductCardWithStockDto Product(
        int id,
        int stock,
        decimal? priceVnd = null,
        decimal? priceUsd = null,
        bool isQuoteOnly = false,
        int? salePercent = null,
        DateTimeOffset? saleEnd = null)
    {
        ProductSaleDto? sale = !isQuoteOnly && salePercent is { } percent && priceVnd is { } vnd && priceUsd is { } usd
            ? new(
                percent,
                saleEnd ?? new DateTimeOffset(2030, 1, 1, 0, 0, 0, TimeSpan.Zero),
                SalePrice.Calculate(CurrencyCode.Vnd, vnd, percent),
                SalePrice.Calculate(CurrencyCode.Usd, usd, percent))
            : null;

        var card = new ProductCardDto(
            id,
            $"SKU-{id}",
            $"Product {id}",
            $"product-{id}",
            null,
            isQuoteOnly ? null : priceVnd,
            isQuoteOnly ? null : priceUsd,
            isQuoteOnly,
            sale);

        return new(card, stock, WarrantyMonths: 0);
    }
}
