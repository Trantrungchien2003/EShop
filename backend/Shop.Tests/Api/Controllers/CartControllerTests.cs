using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Carts;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class CartControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _summaryPath = new("/api/cart/summary", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _customer = null!;

    private HttpClient _administrator = null!;

    public async Task InitializeAsync()
    {
        _customer = api.CreateHttpsClient();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
    }

    public Task DisposeAsync()
    {
        _customer.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task RunningSaleIsAppliedWhileUpcomingAndEndedSalesAreIgnoredAsync()
    {
        var key = $"sale{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Cart {key}", $"Cart {key}");
        var brandId = await AddBrandAsync($"CartBrand {key}");
        var now = DateTimeOffset.UtcNow;

        var running = await CreateProductAsync(
            categoryId,
            brandId,
            stock: 10,
            priceVnd: 1_290_000m,
            priceUsd: 52.50m,
            viName: $"Đang giảm {key}",
            enName: $"Running sale {key}");
        var upcoming = await CreateProductAsync(
            categoryId, brandId, stock: 10, priceVnd: 1_000_000m, priceUsd: 40m);
        var ended = await CreateProductAsync(
            categoryId, brandId, stock: 10, priceVnd: 800_000m, priceUsd: 32.25m);

        await InsertDiscountAsync(running.Id, 20, now.AddHours(-1), now.AddDays(1));
        await InsertDiscountAsync(upcoming.Id, 30, now.AddDays(1), now.AddDays(2));
        await InsertDiscountAsync(ended.Id, 25, now.AddDays(-2), now.AddHours(-1));

        var vndSummary = await PostSummaryAsync(new(
            Language.Vi,
            CurrencyCode.Vnd,
            [new(running.Id, 2), new(upcoming.Id, 1), new(ended.Id, 1)]));

        var expectedSaleVnd = SalePrice.Calculate(CurrencyCode.Vnd, 1_290_000m, 20);
        Assert.Equal(CurrencyCode.Vnd, vndSummary.Currency);
        Assert.True(vndSummary.CanCheckOut);
        Assert.Equal($"Đang giảm {key}", vndSummary.Items[0].Product!.Name);
        Assert.Equal(expectedSaleVnd, vndSummary.Items[0].UnitPrice);
        Assert.Equal(1_290_000m, vndSummary.Items[0].OriginalUnitPrice);
        Assert.Equal(expectedSaleVnd * 2, vndSummary.Items[0].LineTotal);
        Assert.Equal((1_290_000m - expectedSaleVnd) * 2, vndSummary.Items[0].LineSavings);

        Assert.Null(vndSummary.Items[1].Product!.Sale);
        Assert.Equal(1_000_000m, vndSummary.Items[1].UnitPrice);
        Assert.Equal(0m, vndSummary.Items[1].LineSavings);

        Assert.Null(vndSummary.Items[2].Product!.Sale);
        Assert.Equal(800_000m, vndSummary.Items[2].UnitPrice);
        Assert.Equal(0m, vndSummary.Items[2].LineSavings);

        Assert.Equal((1_290_000m * 2) + 1_000_000m + 800_000m, vndSummary.Subtotal);
        Assert.Equal((1_290_000m - expectedSaleVnd) * 2, vndSummary.Savings);
        Assert.Equal(vndSummary.Subtotal - vndSummary.Savings, vndSummary.Total);

        var usdSummary = await PostSummaryAsync(new(
            Language.En,
            CurrencyCode.Usd,
            [new(running.Id, 3)]));

        var expectedSaleUsd = SalePrice.Calculate(CurrencyCode.Usd, 52.50m, 20);
        Assert.Equal(CurrencyCode.Usd, usdSummary.Currency);
        Assert.Equal($"Running sale {key}", usdSummary.Items[0].Product!.Name);
        Assert.Equal(expectedSaleUsd, usdSummary.Items[0].UnitPrice);
        Assert.Equal(expectedSaleUsd * 3, usdSummary.Total);
    }

    [Fact]
    public async Task ExtraPriceFieldsInRequestJsonAreIgnoredAsync()
    {
        var key = $"tamper{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Tamper {key}", $"Tamper {key}");
        var brandId = await AddBrandAsync($"TamperBrand {key}");
        var product = await CreateProductAsync(
            categoryId, brandId, stock: 10, priceVnd: 2_500_000m, priceUsd: 100m);

        var payload = $$"""
            {
              "language": "vi",
              "currency": "vnd",
              "subtotal": 1,
              "savings": 2499999,
              "total": 1,
              "items": [
                {
                  "productId": {{product.Id}},
                  "quantity": 2,
                  "price": 1,
                  "unitPrice": 1,
                  "originalUnitPrice": 1,
                  "lineTotal": 2
                }
              ]
            }
            """;

        using var content = new StringContent(payload, Encoding.UTF8, "application/json");
        using var response = await _customer.PostAsync(_summaryPath, content);
        response.EnsureSuccessStatusCode();

        var summary = (await response.Content.ReadFromJsonAsync<CartSummaryDto>(_jsonOptions))!;
        Assert.Equal(2_500_000m, summary.Items[0].UnitPrice);
        Assert.Equal(5_000_000m, summary.Items[0].LineTotal);
        Assert.Equal(5_000_000m, summary.Subtotal);
        Assert.Equal(0m, summary.Savings);
        Assert.Equal(5_000_000m, summary.Total);
        Assert.True(summary.CanCheckOut);
    }

    [Fact]
    public async Task ReturnsEveryStatusPreservesOrderHidesSecretProductDetailsAndExposesStockOnlyForNotEnoughStockAsync()
    {
        var key = $"stat{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Status {key}", $"Status {key}");
        var brandId = await AddBrandAsync($"StatusBrand {key}");

        var available = await CreateProductAsync(
            categoryId, brandId, stock: 12, priceVnd: 1_000_000m, priceUsd: 40m);
        var lowStock = await CreateProductAsync(
            categoryId, brandId, stock: 3, priceVnd: 600_000m, priceUsd: 24m);
        var outOfStock = await CreateProductAsync(
            categoryId, brandId, stock: 0, priceVnd: 700_000m, priceUsd: 28m);
        var quoteOnly = await CreateProductAsync(
            categoryId, brandId, stock: 5, isQuoteOnly: true);
        var hidden = await CreateProductAsync(
            categoryId,
            brandId,
            sku: $"SECRET-{key}",
            stock: 9,
            isActive: false,
            priceVnd: 9_999_000m,
            priceUsd: 444m,
            viName: $"Sản phẩm bí mật {key}",
            enName: $"Secret product {key}",
            viSlug: $"bi-mat-{key}",
            enSlug: $"secret-{key}");

        var request = new CartSummaryRequest(
            Language.Vi,
            CurrencyCode.Vnd,
            [
                new(quoteOnly.Id, 2),
                new(hidden.Id, 1),
                new(available.Id, 2),
                new(999_999, 1),
                new(lowStock.Id, 5),
                new(outOfStock.Id, 1),
            ]);

        using var response = await _customer.PostAsJsonAsync(_summaryPath, request, _jsonOptions);
        response.EnsureSuccessStatusCode();
        var rawJson = await response.Content.ReadAsStringAsync();

        Assert.DoesNotContain($"SECRET-{key}", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain($"Sản phẩm bí mật {key}", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain($"bi-mat-{key}", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("9999000", rawJson, StringComparison.Ordinal);

        using (var document = JsonDocument.Parse(rawJson))
        {
            Assert.Equal("vnd", document.RootElement.GetProperty("currency").GetString());
            var jsonItems = document.RootElement.GetProperty("items");
            Assert.Equal(6, jsonItems.GetArrayLength());
            Assert.Equal("quoteOnly", jsonItems[0].GetProperty("status").GetString());
            Assert.Equal("unavailable", jsonItems[1].GetProperty("status").GetString());
            Assert.Equal("available", jsonItems[2].GetProperty("status").GetString());
            Assert.Equal("unavailable", jsonItems[3].GetProperty("status").GetString());
            Assert.Equal("notEnoughStock", jsonItems[4].GetProperty("status").GetString());
            Assert.Equal("outOfStock", jsonItems[5].GetProperty("status").GetString());

            foreach (var jsonItem in jsonItems.EnumerateArray())
            {
                Assert.False(jsonItem.TryGetProperty("stock", out _));
                if (jsonItem.TryGetProperty("product", out var productElement)
                    && productElement.ValueKind == JsonValueKind.Object)
                {
                    Assert.False(productElement.TryGetProperty("stock", out _));
                }
            }
        }

        var summary = JsonSerializer.Deserialize<CartSummaryDto>(rawJson, _jsonOptions)!;
        Assert.Equal(
            [quoteOnly.Id, hidden.Id, available.Id, 999_999, lowStock.Id, outOfStock.Id],
            summary.Items.Select(item => item.ProductId));

        Assert.Equal(CartItemStatus.QuoteOnly, summary.Items[0].Status);
        Assert.NotNull(summary.Items[0].Product);
        Assert.Null(summary.Items[0].MaxQuantity);
        Assert.Null(summary.Items[0].UnitPrice);
        Assert.Null(summary.Items[0].LineTotal);

        Assert.Equal(CartItemStatus.Unavailable, summary.Items[1].Status);
        Assert.Null(summary.Items[1].Product);
        Assert.Null(summary.Items[1].MaxQuantity);
        Assert.Null(summary.Items[1].UnitPrice);

        Assert.Equal(CartItemStatus.Available, summary.Items[2].Status);
        Assert.NotNull(summary.Items[2].Product);
        Assert.Null(summary.Items[2].MaxQuantity);
        Assert.Equal(1_000_000m, summary.Items[2].UnitPrice);
        Assert.Equal(2_000_000m, summary.Items[2].LineTotal);

        Assert.Equal(CartItemStatus.Unavailable, summary.Items[3].Status);
        Assert.Null(summary.Items[3].Product);
        Assert.Null(summary.Items[3].MaxQuantity);

        Assert.Equal(CartItemStatus.NotEnoughStock, summary.Items[4].Status);
        Assert.NotNull(summary.Items[4].Product);
        Assert.Equal(3, summary.Items[4].MaxQuantity);
        Assert.Equal(600_000m, summary.Items[4].UnitPrice);
        Assert.Equal(3_000_000m, summary.Items[4].LineTotal);

        Assert.Equal(CartItemStatus.OutOfStock, summary.Items[5].Status);
        Assert.NotNull(summary.Items[5].Product);
        Assert.Null(summary.Items[5].MaxQuantity);
        Assert.Null(summary.Items[5].UnitPrice);
        Assert.Null(summary.Items[5].LineTotal);

        // Totals count only the available line.
        Assert.Equal(2_000_000m, summary.Subtotal);
        Assert.Equal(0m, summary.Savings);
        Assert.Equal(2_000_000m, summary.Total);
        Assert.False(summary.CanCheckOut);
    }

    [Fact]
    public async Task EmptyCartReturnsZeroTotalsAndCannotCheckOutWithoutSignInAsync()
    {
        var summary = await PostSummaryAsync(new(Language.En, CurrencyCode.Usd, []));

        Assert.Equal(CurrencyCode.Usd, summary.Currency);
        Assert.Empty(summary.Items);
        Assert.Equal(0m, summary.Subtotal);
        Assert.Equal(0m, summary.Savings);
        Assert.Equal(0m, summary.Total);
        Assert.False(summary.CanCheckOut);
    }

    [Fact]
    public async Task DuplicateProductIdsReturnBadRequestWithItemsErrorAsync()
    {
        var request = new CartSummaryRequest(
            Language.Vi,
            CurrencyCode.Vnd,
            [new(1, 2), new(1, 3)]);

        using var response = await _customer.PostAsJsonAsync(_summaryPath, request, _jsonOptions);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var errors = document.RootElement.GetProperty("errors");
        Assert.True(errors.TryGetProperty("items", out var itemsErrors));
        Assert.True(itemsErrors.GetArrayLength() > 0);
    }

    [Fact]
    public async Task MoreThanFiftyItemsIsRejectedAsync()
    {
        var items = Enumerable.Range(1, 51).Select(id => new CartItemRequest(id, 1)).ToArray();
        using var response = await _customer.PostAsJsonAsync(
            _summaryPath, new CartSummaryRequest(Language.Vi, CurrencyCode.Vnd, items), _jsonOptions);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("""{"language":"vi","currency":"vnd","items":[{"productId":1,"quantity":0}]}""")]
    [InlineData("""{"language":"vi","currency":"vnd","items":[{"productId":1,"quantity":100}]}""")]
    [InlineData("""{"language":"vi","currency":"eur","items":[]}""")]
    [InlineData("""{"language":"vi","currency":9,"items":[]}""")]
    [InlineData("""{"language":"fr","currency":"vnd","items":[]}""")]
    [InlineData("""{"language":9,"currency":"vnd","items":[]}""")]
    [InlineData("""{"currency":"vnd","items":[]}""")]
    [InlineData("""{"language":"vi","items":[]}""")]
    [InlineData("""{"language":"vi","currency":"vnd"}""")]
    public async Task InvalidPayloadsAreRejectedWithBadRequestAsync(string json)
    {
        using var content = new StringContent(json, Encoding.UTF8, "application/json");
        using var response = await _customer.PostAsync(_summaryPath, content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static int NextNumber() => Interlocked.Increment(ref _lastNumber);

    private async Task<CartSummaryDto> PostSummaryAsync(CartSummaryRequest request)
    {
        using var response = await _customer.PostAsJsonAsync(_summaryPath, request, _jsonOptions);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CartSummaryDto>(_jsonOptions))!;
    }

    private async Task<ProductDto> CreateProductAsync(
        int categoryId,
        int brandId,
        string? sku = null,
        int stock = 10,
        bool isQuoteOnly = false,
        bool isActive = true,
        decimal priceVnd = 1_290_000m,
        decimal priceUsd = 52m,
        string? viName = null,
        string? enName = null,
        string? viSlug = null,
        string? enSlug = null)
    {
        var number = NextNumber();
        var request = new SaveProductRequest(
            sku ?? $"CART-{number:D4}",
            categoryId,
            brandId,
            stock,
            12,
            isQuoteOnly,
            isActive,
            isQuoteOnly ? null : priceVnd,
            isQuoteOnly ? null : priceUsd,
            [],
            new(viName ?? $"Sản phẩm giỏ {number}", viSlug ?? $"san-pham-gio-{number}", string.Empty),
            new(enName ?? $"Cart product {number}", enSlug ?? $"cart-product-{number}", string.Empty));
        using var response = await _administrator.PostAsJsonAsync(
            new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<int> AddCategoryAsync(string viName, string enName)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var slug = $"cart-cat-{Guid.NewGuid():N}";
        var category = new Category
        {
            IsActive = true,
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = viName, Slug = slug },
                new CategoryTranslation { Language = Language.En, Name = enName, Slug = slug },
            },
        };
        context.Categories.Add(category);
        await context.SaveChangesAsync();
        return category.Id;
    }

    private async Task<int> AddBrandAsync(string name)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var brand = new Brand { Name = name, Slug = $"cart-brand-{Guid.NewGuid():N}" };
        context.Brands.Add(brand);
        await context.SaveChangesAsync();
        return brand.Id;
    }

    private async Task InsertDiscountAsync(
        int productId, int percent, DateTimeOffset startAt, DateTimeOffset endAt)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = await context.Products.SingleAsync(item => item.Id == productId);
        product.Discounts.Add(new ProductDiscount { Percent = percent, StartAt = startAt, EndAt = endAt });
        await context.SaveChangesAsync();
    }
}
