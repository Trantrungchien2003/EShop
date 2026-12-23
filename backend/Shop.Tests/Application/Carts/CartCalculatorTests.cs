using Shop.Application.Carts;
using Shop.Application.Products;
using Shop.Domain.Common;
using Shop.Domain.DiscountCodes;
using Shop.Domain.Products;

namespace Shop.Tests.Application.Carts;

public class CartCalculatorTests
{
    private static readonly DateTimeOffset _saleEnd = new(2030, 1, 1, 0, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(1, 16, 16, 20, null, null)]
    [InlineData(1, 15, 15, 0, null, 1)]
    [InlineData(3, 14, 14, 0, 3, null)]
    [InlineData(3, 15, 14, 0, 3, null)]
    [InlineData(3, 13, 13, 0, null, 1)]
    public void ResellerWinsOnlyBelowSaleAndTier(int quantity, int offer, int expected, int percent, int? tier, int? level)
    {
        var product = Product(1, 10, 100000, 20, salePercent: 20) with
        {
            PriceTiers = [new(CurrencyCode.Usd, 3, 14)],
            ResellerPrices = [new(CurrencyCode.Usd, 1, offer), new(CurrencyCode.Vnd, 1, 1)]
        };
        var price = CartCalculator.PriceFixedProduct(CurrencyCode.Usd, product, quantity, 1)!.Value;
        Assert.Equal(expected, price.UnitPrice);
        Assert.Equal(percent, price.DiscountPercent);
        Assert.Equal(tier, price.TierMinQuantity);
        Assert.Equal(level, price.ResellerLevel);
    }

    [Theory]
    [InlineData(1, 16, null)]
    [InlineData(2, 16, null)]
    [InlineData(4, 14, 4)]
    [InlineData(6, 14, 4)]
    [InlineData(7, 12, 7)]
    public void CheapestSaleOrEligibleTierWins(int quantity, int expected, int? minimum)
    {
        var product = Product(1, 10, 100000, 20, salePercent: 20) with
        {
            PriceTiers = [new(CurrencyCode.Usd, 7, 12), new(CurrencyCode.Usd, 2, 18),
                new(CurrencyCode.Usd, 4, 14), new(CurrencyCode.Vnd, 4, 10)]
        };
        var price = CartCalculator.PriceFixedProduct(CurrencyCode.Usd, product, quantity)!.Value;
        Assert.Equal(expected, price.UnitPrice);
        Assert.Equal(minimum, price.TierMinQuantity);
        Assert.Equal(minimum.HasValue ? 0 : 20, price.DiscountPercent);
    }

    [Theory]
    [InlineData(20, 42, 3)]
    [InlineData(40, 36, null)]
    public void CodeCompetesWithTierAtOriginalPrice(int percent, int total, int? minimum)
    {
        var now = DateTimeOffset.UtcNow;
        var code = new DiscountCode
        {
            Code = "SAVE",
            Kind = DiscountCodeKind.Percent,
            Percent = percent,
            StartAt = now,
            EndAt = now.AddHours(1),
            IsActive = true
        };
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, 10, 100000, 20) with { PriceTiers = [new(CurrencyCode.Usd, 3, 14)] }
        };
        var cart = CartCalculator.Calculate(CurrencyCode.Usd, [new(1, 3)], products, code.Code, code, now);
        Assert.Equal(total, cart.Total);
        Assert.Equal(minimum, Assert.Single(cart.Items).TierMinQuantity);
        Assert.Equal(minimum.HasValue, cart.DiscountCodeError?.Reason == DiscountCodeError.NotBetter);
    }

    [Theory]
    [InlineData(20, 42, 1)]
    [InlineData(40, 36, null)]
    public void CodeCompetesWithResellerAtOriginalPrice(int percent, int total, int? level)
    {
        var now = DateTimeOffset.UtcNow;
        var code = new DiscountCode
        {
            Code = "SAVE",
            Kind = DiscountCodeKind.Percent,
            Percent = percent,
            StartAt = now,
            EndAt = now.AddHours(1),
            IsActive = true
        };
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, 10, 100000, 20) with { ResellerPrices = [new(CurrencyCode.Usd, 1, 14)] }
        };
        var cart = CartCalculator.Calculate(CurrencyCode.Usd, [new(1, 3)], products, code.Code, code, now, 1);
        Assert.Equal(total, cart.Total);
        Assert.Equal(level, Assert.Single(cart.Items).ResellerLevel);
        Assert.Equal(level.HasValue, cart.DiscountCodeError?.Reason == DiscountCodeError.NotBetter);
    }

    [Fact]
    public void CalculatesVndSaleAndRegularLinesAndTotals()
    {
        var salePriceVnd = SalePrice.Calculate(CurrencyCode.Vnd, 1_290_000m, 15); // 1,097,000
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, stock: 10, priceVnd: 1_290_000m, priceUsd: 52m, salePercent: 15),
            [2] = Product(2, stock: 5, priceVnd: 450_000m, priceUsd: 18m),
        };

        var summary = CartCalculator.Calculate(
            CurrencyCode.Vnd,
            [new(1, 2), new(2, 3)],
            products);

        Assert.Equal(CurrencyCode.Vnd, summary.Currency);
        Assert.True(summary.CanCheckOut);
        Assert.Equal(2, summary.Items.Count);

        var first = summary.Items[0];
        Assert.Equal(CartItemStatus.Available, first.Status);
        Assert.Null(first.MaxQuantity);
        Assert.Equal(salePriceVnd, first.UnitPrice);
        Assert.Equal(1_290_000m, first.OriginalUnitPrice);
        Assert.Equal(salePriceVnd * 2, first.LineTotal);
        Assert.Equal((1_290_000m - salePriceVnd) * 2, first.LineSavings);

        var second = summary.Items[1];
        Assert.Equal(CartItemStatus.Available, second.Status);
        Assert.Null(second.MaxQuantity);
        Assert.Equal(450_000m, second.UnitPrice);
        Assert.Equal(450_000m, second.OriginalUnitPrice);
        Assert.Equal(1_350_000m, second.LineTotal);
        Assert.Equal(0m, second.LineSavings);

        Assert.Equal((1_290_000m * 2) + (450_000m * 3), summary.Subtotal);
        Assert.Equal((1_290_000m - salePriceVnd) * 2, summary.Savings);
        Assert.Equal(summary.Subtotal - summary.Savings, summary.Total);
        Assert.Equal((salePriceVnd * 2) + 1_350_000m, summary.Total);
    }

    [Fact]
    public void CalculatesUsdWithCentsAndMaxQuantityNinetyNine()
    {
        var salePriceUsd = SalePrice.Calculate(CurrencyCode.Usd, 19.99m, 15); // 16.99
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [10] = Product(10, stock: 200, priceVnd: 500_000m, priceUsd: 19.99m, salePercent: 15),
            [11] = Product(11, stock: 99, priceVnd: 100_000m, priceUsd: 4.75m),
        };

        var summary = CartCalculator.Calculate(
            CurrencyCode.Usd,
            [new(10, 99), new(11, 99)],
            products);

        Assert.Equal(CurrencyCode.Usd, summary.Currency);
        Assert.True(summary.CanCheckOut);

        var saleLine = summary.Items[0];
        Assert.Equal(16.99m, salePriceUsd);
        Assert.Equal(16.99m, saleLine.UnitPrice);
        Assert.Equal(19.99m, saleLine.OriginalUnitPrice);
        Assert.Equal(1_682.01m, saleLine.LineTotal);
        Assert.Equal(297.00m, saleLine.LineSavings);

        var regularLine = summary.Items[1];
        Assert.Equal(4.75m, regularLine.UnitPrice);
        Assert.Equal(470.25m, regularLine.LineTotal);
        Assert.Equal(0m, regularLine.LineSavings);

        Assert.Equal((19.99m * 99) + (4.75m * 99), summary.Subtotal);
        Assert.Equal(297.00m, summary.Savings);
        Assert.Equal(2_152.26m, summary.Total);
        Assert.Equal(summary.Subtotal - summary.Savings, summary.Total);
    }

    [Fact]
    public void MixedStatusesPreserveOrderAndOnlyCountAvailableLinesInTotals()
    {
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, stock: 2, priceVnd: 1_000_000m, priceUsd: 40m, salePercent: 10),
            [2] = Product(2, stock: 0, priceVnd: 800_000m, priceUsd: 32m),
            [3] = Product(3, stock: 5, isQuoteOnly: true),
            [4] = Product(4, stock: 10, priceVnd: 500_000m, priceUsd: 20m, salePercent: 20),
        };

        var summary = CartCalculator.Calculate(
            CurrencyCode.Usd,
            [new(999, 1), new(1, 5), new(2, 1), new(3, 2), new(4, 3)],
            products);

        Assert.False(summary.CanCheckOut);
        Assert.Equal([999, 1, 2, 3, 4], summary.Items.Select(line => line.ProductId));

        var unavailable = summary.Items[0];
        Assert.Equal(CartItemStatus.Unavailable, unavailable.Status);
        Assert.Null(unavailable.Product);
        Assert.Null(unavailable.MaxQuantity);
        Assert.Null(unavailable.UnitPrice);
        Assert.Null(unavailable.OriginalUnitPrice);
        Assert.Null(unavailable.LineTotal);
        Assert.Null(unavailable.LineSavings);

        var notEnough = summary.Items[1];
        Assert.Equal(CartItemStatus.NotEnoughStock, notEnough.Status);
        Assert.NotNull(notEnough.Product);
        Assert.Equal(2, notEnough.MaxQuantity);
        Assert.Equal(36m, notEnough.UnitPrice);
        Assert.Equal(40m, notEnough.OriginalUnitPrice);
        Assert.Equal(180m, notEnough.LineTotal);
        Assert.Equal(20m, notEnough.LineSavings);

        var outOfStock = summary.Items[2];
        Assert.Equal(CartItemStatus.OutOfStock, outOfStock.Status);
        Assert.NotNull(outOfStock.Product);
        Assert.Null(outOfStock.MaxQuantity);
        Assert.Null(outOfStock.UnitPrice);
        Assert.Null(outOfStock.OriginalUnitPrice);
        Assert.Null(outOfStock.LineTotal);
        Assert.Null(outOfStock.LineSavings);

        var quoteOnly = summary.Items[3];
        Assert.Equal(CartItemStatus.QuoteOnly, quoteOnly.Status);
        Assert.NotNull(quoteOnly.Product);
        Assert.Null(quoteOnly.MaxQuantity);
        Assert.Null(quoteOnly.UnitPrice);
        Assert.Null(quoteOnly.OriginalUnitPrice);
        Assert.Null(quoteOnly.LineTotal);
        Assert.Null(quoteOnly.LineSavings);

        var available = summary.Items[4];
        Assert.Equal(CartItemStatus.Available, available.Status);
        Assert.NotNull(available.Product);
        Assert.Null(available.MaxQuantity);
        Assert.Equal(16m, available.UnitPrice);
        Assert.Equal(20m, available.OriginalUnitPrice);
        Assert.Equal(48m, available.LineTotal);
        Assert.Equal(12m, available.LineSavings);

        // Totals include only item 4 (the sole available line).
        Assert.Equal(60m, summary.Subtotal);
        Assert.Equal(12m, summary.Savings);
        Assert.Equal(48m, summary.Total);
    }

    [Fact]
    public void EmptyCartReturnsZeroTotalsAndCannotCheckOut()
    {
        var summary = CartCalculator.Calculate(
            CurrencyCode.Vnd,
            [],
            new Dictionary<int, ProductCardWithStockDto>());

        Assert.Equal(CurrencyCode.Vnd, summary.Currency);
        Assert.Empty(summary.Items);
        Assert.Equal(0m, summary.Subtotal);
        Assert.Equal(0m, summary.Savings);
        Assert.Equal(0m, summary.Total);
        Assert.False(summary.CanCheckOut);
    }

    [Fact]
    public void MinimumAndNotBetterUseOnlyAvailableLinesAtOwnPrices()
    {
        var now = DateTimeOffset.UtcNow;
        var code = new DiscountCode
        {
            Code = "SAVE",
            Kind = DiscountCodeKind.Percent,
            Percent = 20,
            MinOrderUsd = 17,
            StartAt = now,
            EndAt = now.AddHours(1),
            IsActive = true
        };
        var products = new Dictionary<int, ProductCardWithStockDto>
        {
            [1] = Product(1, 3, 100000, 20, salePercent: 20),
            [2] = Product(2, 0, 100000, 20)
        };
        CartSummaryDto Calculate() => CartCalculator.Calculate(CurrencyCode.Usd, [new(1, 1), new(2, 1)], products, code.Code, code, now);
        Assert.Equal(new DiscountCodeErrorDto(DiscountCodeError.BelowMinimum, 17), Calculate().DiscountCodeError);
        code.MinOrderUsd = 16;
        var summary = Calculate();
        Assert.Equal(new DiscountCodeErrorDto(DiscountCodeError.NotBetter, null), summary.DiscountCodeError);
        Assert.Null(summary.DiscountCode);
        Assert.Equal(16, summary.Total);
        Assert.Null(summary.Items[1].CodeDiscount);
    }

    private static ProductCardWithStockDto Product(
        int id,
        int stock,
        decimal? priceVnd = null,
        decimal? priceUsd = null,
        bool isQuoteOnly = false,
        int? salePercent = null)
    {
        ProductSaleDto? sale = !isQuoteOnly && salePercent is { } percent && priceVnd is { } vnd && priceUsd is { } usd
            ? new(
                percent,
                _saleEnd,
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
