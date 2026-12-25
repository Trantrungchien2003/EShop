using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Carts;
using Shop.Application.Customers;
using Shop.Application.Orders;
using Shop.Application.Payments;
using Shop.Application.Products;
using Shop.Application.Quotes;
using Shop.Application.Stores;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class OrdersControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _ordersPath = new("/api/orders", UriKind.Relative);

    private static readonly Uri _lookupPath = new("/api/orders/lookup", UriKind.Relative);

    private static readonly Uri _adminStorePath = new("/api/admin/store", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _customer = null!;

    private HttpClient _administrator = null!;

    public async Task InitializeAsync()
    {
        _customer = await api.CreateConfirmedCustomerAsync();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
    }

    public Task DisposeAsync()
    {
        _customer.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    private sealed class QuoteRecorder : IQuotePdfRenderer
    {
        public decimal? Total { get; private set; }
        public byte[] Render(QuoteDocument quote)
        {
            Total = quote.Total;
            return [1];
        }
    }

    [Fact]
    public async Task CheckoutChecksCustomerBeforeValidatingTheBodyAsync()
    {
        using var guest = api.CreateHttpsClient();
        using var customer = api.CreateHttpsClient();
        using var registered = await CustomerApiFixture.RegisterAsync(customer, CustomerApiFixture.NewEmail());
        registered.EnsureSuccessStatusCode();

        foreach (var client in new[] { guest, _administrator, customer })
        {
            using var response = await client.PostAsJsonAsync(_ordersPath, new { });
            Assert.Equal(client == customer ? HttpStatusCode.Forbidden : HttpStatusCode.Unauthorized, response.StatusCode);
            var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal(client == customer ? "emailNotConfirmed" : "signInRequired", problem.GetProperty("reason").GetString());
        }
    }

    [Fact]
    public async Task ResellerPricingIsPrivateAndRecheckedForEachRequestAsync()
    {
        var key = $"dealer{NextNumber()}";
        ProductResellerPriceDto[] prices = [new(CurrencyCode.Vnd, 1, 678921), new(CurrencyCode.Usd, 3, 31.25m)];
        var product = await CreateProductAsync(await AddCategoryAsync(key), await AddBrandAsync(key), prices: [prices[1], prices[0]]);
        var saved = await _administrator.GetFromJsonAsync<ProductDto>(new Uri($"/api/admin/products/{product.Id}", UriKind.Relative), _jsonOptions);
        Assert.Equal(prices, saved!.ResellerPrices);
        var pricePath = new Uri($"/api/account/reseller-prices?ids={product.Id}&currency=vnd", UriKind.Relative);
        using var guest = api.CreateHttpsClient();
        using var anonymous = await guest.GetAsync(pricePath);
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);

        var request = CreateValidRequest(Guid.NewGuid(), [new(product.Id, 1)], 678921);
        async Task<CartSummaryItemDto> LineAsync()
        {
            using var summary = await _customer.PostAsJsonAsync(new Uri("/api/cart/summary", UriKind.Relative),
                new CartSummaryRequest(Language.Vi, CurrencyCode.Vnd, request.Items), _jsonOptions);
            return Assert.Single((await summary.Content.ReadFromJsonAsync<CartSummaryDto>(_jsonOptions))!.Items);
        }
        Assert.Equal(1000000m, (await LineAsync()).UnitPrice);
        var email = CustomerApiFixture.NewEmail();
        using var registration = await CustomerApiFixture.RegisterAsync(_customer, email);
        registration.EnsureSuccessStatusCode();
        await api.ConfirmCustomerAsync(email);
        var page = await _administrator.GetFromJsonAsync<ResellerPage>(new Uri($"/api/admin/resellers?search={email}", UriKind.Relative));
        var userId = Assert.Single(page!.Items).UserId;
        var listPath = new Uri("/api/admin/resellers", UriKind.Relative);
        Assert.DoesNotContain((await _administrator.GetFromJsonAsync<ResellerPage>(listPath))!.Items, item => item.UserId == userId);
        async Task SetAsync(int id, int? level, HttpStatusCode expected)
        {
            using var response = await _administrator.PutAsJsonAsync(new Uri($"/api/admin/resellers/{id}", UriKind.Relative), new { resellerLevel = level });
            Assert.Equal(expected, response.StatusCode);
            if (expected == HttpStatusCode.BadRequest)
            {
                Assert.True((await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").TryGetProperty("resellerLevel", out _));
            }
        }
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var staff = await context.UserRoles.Select(role => role.UserId).FirstAsync();
        await SetAsync(staff, 1, HttpStatusCode.NotFound);
        await SetAsync(int.MaxValue, 1, HttpStatusCode.NotFound);
        await SetAsync(userId, 4, HttpStatusCode.BadRequest);
        using var tooMany = await _customer.GetAsync(new Uri($"/api/account/reseller-prices?ids={string.Join('.', Enumerable.Range(1, 51))}&currency=vnd", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadRequest, tooMany.StatusCode);
        await SetAsync(userId, 2, HttpStatusCode.NoContent);
        Assert.Empty((await _customer.GetFromJsonAsync<ResellerPricesDto>(pricePath))!.Items);
        Assert.Equal(1000000m, (await LineAsync()).UnitPrice);
        await SetAsync(userId, 1, HttpStatusCode.NoContent);
        Assert.Contains((await _administrator.GetFromJsonAsync<ResellerPage>(listPath))!.Items, item => item.UserId == userId && item.ResellerLevel == 1);
        Assert.Equal(1, (await _customer.GetFromJsonAsync<CustomerDto>(new Uri("/api/account/me", UriKind.Relative)))!.ResellerLevel);
        using var response = await _customer.GetAsync(pricePath);
        Assert.True(response.Headers.CacheControl!.NoStore);
        Assert.True(response.Headers.CacheControl.Private);
        Assert.Equal(678921m, Assert.Single((await response.Content.ReadFromJsonAsync<ResellerPricesDto>())!.Items).Price);
        foreach (var path in new[] { $"/api/products/{product.Vi.Slug}", $"/api/products?language=vi&currency=vnd&search={product.Sku}", $"/api/products/compare?id={product.Id}", "/api/products/best-sellers", "/api/products/filters?language=vi&currency=vnd", "/api/categories/menu", "/api/sitemap" })
        {
            var json = await _customer.GetStringAsync(new Uri(path, UriKind.Relative));
            Assert.DoesNotContain("resellerPrices", json, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("678921", json, StringComparison.Ordinal);
        }
        var line = await LineAsync();
        Assert.Equal(1, line.ResellerLevel);
        Assert.Equal(678921m, line.UnitPrice);
        using var placed = await _customer.PostAsJsonAsync(_ordersPath, request, _jsonOptions);
        Assert.Equal(HttpStatusCode.Created, placed.StatusCode);
        var orderItem = Assert.Single((await placed.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!.Items);
        Assert.Equal(1, orderItem.ResellerLevel);
        Assert.Equal(678921m, orderItem.UnitPrice);
        Assert.Equal(1, (await context.OrderItems.SingleAsync(item => item.ProductId == product.Id)).ResellerLevel);
        await SetAsync(userId, null, HttpStatusCode.NoContent);
        Assert.Null((await _customer.GetFromJsonAsync<ResellerPricesDto>(pricePath))!.Level);
        Assert.Equal(1000000m, (await LineAsync()).UnitPrice);
    }

    [Fact]
    public async Task SignedInResellersPdfUsesPublicPriceAsync()
    {
        var key = $"pdf{NextNumber()}";
        var product = await CreateProductAsync(await AddCategoryAsync(key), await AddBrandAsync(key), prices: [new(CurrencyCode.Vnd, 1, 678921)]);
        var recorder = new QuoteRecorder();
        await using var factory = api.WithWebHostBuilder(builder => builder.ConfigureTestServices(services => services.AddSingleton<IQuotePdfRenderer>(recorder)));
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });
        var email = CustomerApiFixture.NewEmail();
        using var registration = await CustomerApiFixture.RegisterAsync(client, email);
        registration.EnsureSuccessStatusCode();
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        (await context.Users.SingleAsync(user => user.Email == email)).ResellerLevel = 1;
        await context.SaveChangesAsync();
        Assert.Equal(1, (await client.GetFromJsonAsync<CustomerDto>(new Uri("/api/account/me", UriKind.Relative)))!.ResellerLevel);
        using var response = await client.PostAsJsonAsync(new Uri("/api/quotes/pdf", UriKind.Relative),
            new QuoteRequest(Language.Vi, CurrencyCode.Vnd, [new(product.Id, 1)]), _jsonOptions);
        response.EnsureSuccessStatusCode();
        Assert.Equal(1000000m, recorder.Total);
    }

    [Fact]
    public async Task PriceTiersRoundTripAndApplyToCartAndOrderAsync()
    {
        var key = $"tiers{NextNumber()}";
        ProductPriceTierDto[] tiers = [new(CurrencyCode.Vnd, 3, 800000), new(CurrencyCode.Vnd, 5, 700000), new(CurrencyCode.Usd, 3, 35.25m)];
        var product = await CreateProductAsync(await AddCategoryAsync(key), await AddBrandAsync(key), tiers: [tiers[2], tiers[1], tiers[0]]);
        var saved = await _administrator.GetFromJsonAsync<ProductDto>(
            new Uri($"/api/admin/products/{product.Id}", UriKind.Relative), _jsonOptions);
        Assert.Equal(tiers, saved!.PriceTiers);
        var detail = await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{product.Vi.Slug}", UriKind.Relative), _jsonOptions);
        Assert.Equal(tiers, detail!.PriceTiers);
        var request = CreateValidRequest(Guid.NewGuid(), [new(product.Id, 4)], 3200000);
        using var summary = await _customer.PostAsJsonAsync(new Uri("/api/cart/summary", UriKind.Relative),
            new CartSummaryRequest(Language.Vi, CurrencyCode.Vnd, request.Items), _jsonOptions);
        var cart = await summary.Content.ReadFromJsonAsync<CartSummaryDto>(_jsonOptions);
        Assert.Equal(3, Assert.Single(cart!.Items).TierMinQuantity);
        Assert.Equal(3200000, cart.Total);
        using var placed = await _customer.PostAsJsonAsync(_ordersPath, request, _jsonOptions);
        Assert.Equal(HttpStatusCode.Created, placed.StatusCode);
        var tracking = await placed.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions);
        var line = Assert.Single(tracking!.Items);
        Assert.Equal(3, line.TierMinQuantity);
        Assert.Equal(0, line.DiscountPercent);
        Assert.Equal(800000, line.UnitPrice);
        Assert.Equal(1000000, line.OriginalUnitPrice);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        Assert.Equal(3, (await context.OrderItems.SingleAsync(item => item.ProductId == product.Id)).TierMinQuantity);
    }

    [Fact]
    public async Task PlaceOrderStoresSaleDetailsLeavesStockUnchangedAndIgnoresRequestPricesAsync()
    {
        var key = $"sale{NextNumber()}";
        var categoryId = await AddCategoryAsync($"OrderCat {key}");
        var brandId = await AddBrandAsync($"OrderBrand {key}");
        var now = DateTimeOffset.UtcNow;

        var onSale = await CreateProductAsync(
            categoryId,
            brandId,
            sku: $"ORD-SALE-{key}",
            stock: 10,
            priceVnd: 1_290_000m,
            priceUsd: 52m,
            viName: $"Máy in giảm giá {key}",
            enName: $"Discounted printer {key}");
        var regular = await CreateProductAsync(
            categoryId,
            brandId,
            sku: $"ORD-REG-{key}",
            stock: 6,
            priceVnd: 500_000m,
            priceUsd: 20m,
            viName: $"Giấy in {key}",
            enName: $"Receipt paper {key}");
        await InsertDiscountAsync(onSale.Id, 20, now.AddHours(-1), now.AddDays(1));

        var expectedSalePrice = SalePrice.Calculate(CurrencyCode.Vnd, 1_290_000m, 20);
        var expectedTotal = (expectedSalePrice * 2) + 500_000m;
        var requestId = Guid.NewGuid();

        var tamperedJson = $$"""
            {
              "requestId": "{{requestId}}",
              "language": "vi",
              "customerName": "  Nguyễn Văn A  ",
              "phone": "+84 912 345 678",
              "email": "  buyer@example.com  ",
              "countryCode": "VN",
              "province": "  Hà Nội  ",
              "address": "  123 Phố Huế  ",
              "note": "  Giao giờ hành chính  ",
              "paymentMethod": "cashOnDelivery",
              "hasConsented": true,
              "currency": "usd",
              "total": 1,
              "expectedTotal": {{expectedTotal.ToString(CultureInfo.InvariantCulture)}},
              "items": [
                { "productId": {{onSale.Id}}, "quantity": 2, "unitPrice": 1, "originalUnitPrice": 1, "discountPercent": 99 },
                { "productId": {{regular.Id}}, "quantity": 1, "unitPrice": 1, "total": 1, "warrantyMonths": 99 }
              ]
            }
            """;

        using var content = new StringContent(tamperedJson, Encoding.UTF8, "application/json");
        using var response = await _customer.PostAsync(_ordersPath, content);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var tracking = (await response.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
        Assert.Equal(OrderStatus.New, tracking.Status);
        Assert.Equal(Language.Vi, tracking.Language);
        Assert.Equal(CurrencyCode.Vnd, tracking.Currency);
        Assert.Equal(PaymentMethod.CashOnDelivery, tracking.PaymentMethod);
        Assert.Equal(PaymentStatus.Unpaid, tracking.PaymentStatus);
        Assert.Null(tracking.ShippingFee);
        Assert.Equal(expectedTotal, tracking.ItemsTotal);
        Assert.Equal(expectedTotal, tracking.Total);
        Assert.Equal(expectedTotal, tracking.AmountDue);
        Assert.Null(tracking.BankTransfer);
        Assert.Single(tracking.History);
        Assert.Equal(OrderStatus.New, tracking.History[0].Status);

        Assert.Equal(2, tracking.Items.Count);
        Assert.Equal(onSale.Id, tracking.Items[0].ProductId);
        Assert.Equal($"ORD-SALE-{key}", tracking.Items[0].Sku);
        Assert.Equal($"Máy in giảm giá {key}", tracking.Items[0].Name);
        Assert.Equal(1_290_000m, tracking.Items[0].OriginalUnitPrice);
        Assert.Equal(20, tracking.Items[0].DiscountPercent);
        Assert.Equal(expectedSalePrice, tracking.Items[0].UnitPrice);
        Assert.Equal(expectedSalePrice * 2, tracking.Items[0].LineTotal);

        Assert.Equal(0, tracking.Items[1].DiscountPercent);
        Assert.Equal(500_000m, tracking.Items[1].OriginalUnitPrice);
        Assert.Equal(500_000m, tracking.Items[1].UnitPrice);

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        await context.Products.Where(product => product.Id == regular.Id)
            .ExecuteUpdateAsync(update => update.SetProperty(product => product.WarrantyMonths, 24));
        var savedOrder = await context.Orders
            .Include(order => order.Items)
            .Include(order => order.Logs)
            .AsSplitQuery()
            .SingleAsync(order => order.RequestId == requestId);
        Assert.NotNull(savedOrder.UserId);
        Assert.Equal(expectedTotal, savedOrder.Total);
        Assert.All(savedOrder.Items, item => Assert.Equal(12, item.WarrantyMonths));
        Assert.Equal("0912345678", savedOrder.Phone);
        Assert.Single(savedOrder.Logs);
        Assert.Null(savedOrder.Logs.Single().UserId);

        // Stock is only checked when ordering and deducted on confirmation.
        Assert.Equal(10, await context.Products.Where(item => item.Id == onSale.Id).Select(item => item.Stock).SingleAsync());
        Assert.Equal(6, await context.Products.Where(item => item.Id == regular.Id).Select(item => item.Stock).SingleAsync());
    }

    [Fact]
    public async Task WrongExpectedTotalReturnsConflictPriceChangedWithUpdatedCartAndSavesNothingAsync()
    {
        var key = $"price{NextNumber()}";
        var categoryId = await AddCategoryAsync($"PriceCat {key}");
        var brandId = await AddBrandAsync($"PriceBrand {key}");
        var product = await CreateProductAsync(categoryId, brandId, stock: 5, priceVnd: 1_500_000m, priceUsd: 60m);

        var requestId = Guid.NewGuid();
        var request = CreateValidRequest(requestId, [new(product.Id, 2)], expectedTotal: 2_000_000m);

        using var response = await _customer.PostAsJsonAsync(_ordersPath, request, _jsonOptions);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("priceChanged", document.RootElement.GetProperty("reason").GetString());
        var cart = document.RootElement.GetProperty("cart").Deserialize<CartSummaryDto>(_jsonOptions)!;
        Assert.True(cart.CanCheckOut);
        Assert.Equal(3_000_000m, cart.Total);
        Assert.Single(cart.Items);

        Assert.Equal(0, await CountOrdersByRequestIdAsync(requestId));
    }

    [Fact]
    public async Task QuoteOnlyHiddenSoldOutAndTooManyItemsReturnConflictItemsUnavailableAndSaveNothingAsync()
    {
        var key = $"unavail{NextNumber()}";
        var categoryId = await AddCategoryAsync($"UnavailCat {key}");
        var brandId = await AddBrandAsync($"UnavailBrand {key}");

        var quoteOnly = await CreateProductAsync(categoryId, brandId, stock: 5, isQuoteOnly: true);
        var hidden = await CreateProductAsync(categoryId, brandId, stock: 5, isActive: false, priceVnd: 1_000_000m);
        var soldOut = await CreateProductAsync(categoryId, brandId, stock: 0, priceVnd: 1_000_000m);
        var lowStock = await CreateProductAsync(categoryId, brandId, stock: 2, priceVnd: 1_000_000m);

        CartItemRequest[] cases =
        [
            new(quoteOnly.Id, 1),
            new(hidden.Id, 1),
            new(soldOut.Id, 1),
            new(lowStock.Id, 3),
        ];
        CartItemStatus[] expectedStatuses =
        [
            CartItemStatus.QuoteOnly,
            CartItemStatus.Unavailable,
            CartItemStatus.OutOfStock,
            CartItemStatus.NotEnoughStock,
        ];

        for (var index = 0; index < cases.Length; index++)
        {
            var requestId = Guid.NewGuid();
            var request = CreateValidRequest(requestId, [cases[index]], expectedTotal: 1_000_000m);

            using var response = await _customer.PostAsJsonAsync(_ordersPath, request, _jsonOptions);

            Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal("itemsUnavailable", document.RootElement.GetProperty("reason").GetString());
            var cart = document.RootElement.GetProperty("cart").Deserialize<CartSummaryDto>(_jsonOptions)!;
            Assert.False(cart.CanCheckOut);
            Assert.Equal(expectedStatuses[index], Assert.Single(cart.Items).Status);
            Assert.Equal(0, await CountOrdersByRequestIdAsync(requestId));
        }
    }

    [Fact]
    public async Task SameRequestIdSequentiallyAndConcurrentlyCreatesOnlyOneOrderAsync()
    {
        var key = $"idem{NextNumber()}";
        var categoryId = await AddCategoryAsync($"IdemCat {key}");
        var brandId = await AddBrandAsync($"IdemBrand {key}");
        var product = await CreateProductAsync(categoryId, brandId, stock: 10, priceVnd: 800_000m);

        // Sequential retry returns 200 with the original order even if expectedTotal differs on retry.
        var sequentialId = Guid.NewGuid();
        var firstRequest = CreateValidRequest(sequentialId, [new(product.Id, 1)], expectedTotal: 800_000m);
        using var first = await _customer.PostAsJsonAsync(_ordersPath, firstRequest, _jsonOptions);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        var firstOrder = (await first.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;

        var retryRequest = firstRequest with { ExpectedTotal = 1m };
        using var second = await _customer.PostAsJsonAsync(_ordersPath, retryRequest, _jsonOptions);
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
        var secondOrder = (await second.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
        Assert.Equal(firstOrder.Code, secondOrder.Code);
        Assert.Equal(1, await CountOrdersByRequestIdAsync(sequentialId));

        // Concurrent retries at the same moment still create exactly one order.
        var concurrentId = Guid.NewGuid();
        var concurrentRequest = CreateValidRequest(concurrentId, [new(product.Id, 1)], expectedTotal: 800_000m);
        var responses = await Task.WhenAll(
            Enumerable.Range(0, 5).Select(_ => _customer.PostAsJsonAsync(_ordersPath, concurrentRequest, _jsonOptions)));
        try
        {
            var createdCount = responses.Count(response => response.StatusCode == HttpStatusCode.Created);
            var okCount = responses.Count(response => response.StatusCode == HttpStatusCode.OK);
            Assert.Equal(1, createdCount);
            Assert.Equal(4, okCount);

            var codes = new HashSet<string>(StringComparer.Ordinal);
            foreach (var response in responses)
            {
                var order = (await response.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
                codes.Add(order.Code);
            }

            Assert.Single(codes);
            Assert.Equal(1, await CountOrdersByRequestIdAsync(concurrentId));
        }
        finally
        {
            foreach (var response in responses)
            {
                response.Dispose();
            }
        }
    }

    [Fact]
    public async Task InvalidOrderFieldsReturnBadRequestUnderExpectedNamesAsync()
    {
        var invalidServiceRequest = new PlaceOrderRequest(
            Guid.NewGuid(),
            Language.Vi,
            "Nguyễn Văn B",
            "12345",
            "not-an-email",
            "US",
            "Hà Nội",
            "123 Phố Huế",
            null,
            PaymentMethod.CashOnDelivery,
            HasConsented: false,
            [new(1, 1)],
            ExpectedTotal: 100_000m);

        using (var response = await _customer.PostAsJsonAsync(_ordersPath, invalidServiceRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var errors = document.RootElement.GetProperty("errors");
            Assert.Contains("quoteRequired", ReadMessages(errors, "countryCode"));
            Assert.NotEmpty(ReadMessages(errors, "phone"));
            Assert.NotEmpty(ReadMessages(errors, "email"));
            Assert.NotEmpty(ReadMessages(errors, "hasConsented"));
        }

        var blankNameRequest = CreateValidRequest(Guid.NewGuid(), [new(1, 1)], 100_000m) with
        {
            CustomerName = "   ",
        };
        using (var response = await _customer.PostAsJsonAsync(_ordersPath, blankNameRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var errors = document.RootElement.GetProperty("errors");
            Assert.NotEmpty(ReadMessages(errors, "customerName"));
        }
    }

    [Fact]
    public async Task LookupNormalizesPhoneAndCodeBuildsHistoryAndLeaksNoPersonalDataAsync()
    {
        var key = $"lookup{NextNumber()}";
        var categoryId = await AddCategoryAsync($"LookupCat {key}");
        var brandId = await AddBrandAsync($"LookupBrand {key}");
        var product = await CreateProductAsync(categoryId, brandId, stock: 5, priceVnd: 900_000m);

        var requestId = Guid.NewGuid();
        var request = new PlaceOrderRequest(
            requestId,
            Language.Vi,
            "Nguyễn Văn Bí Mật",
            "+84 912 345 678",
            "private-customer@example.com",
            "VN",
            "Tỉnh Bí Mật",
            "999 Đường Riêng Tư",
            "Ghi chú riêng của khách",
            PaymentMethod.CashOnDelivery,
            HasConsented: true,
            [new(product.Id, 1)],
            ExpectedTotal: 900_000m);

        OrderTrackingDto placed;
        using (var placeResponse = await _customer.PostAsJsonAsync(_ordersPath, request, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Created, placeResponse.StatusCode);
            placed = (await placeResponse.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
        }

        var confirmedAt = placed.CreatedAt.AddMinutes(30);
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var order = await context.Orders.Include(item => item.Logs).SingleAsync(item => item.RequestId == requestId);
            var staffUserId = await context.Users.Select(user => user.Id).FirstAsync();
            order.Status = OrderStatus.Confirmed;
            order.Logs.Add(new OrderLog
            {
                Status = OrderStatus.New,
                UserId = staffUserId,
                Note = "Ghi chú nội bộ 1",
                CreatedAt = placed.CreatedAt.AddMinutes(5),
            });
            order.Logs.Add(new OrderLog
            {
                Status = OrderStatus.Confirmed,
                UserId = staffUserId,
                Note = "Ghi chú nội bộ xác nhận",
                CreatedAt = confirmedAt,
            });
            order.Logs.Add(new OrderLog
            {
                Status = OrderStatus.Confirmed,
                UserId = staffUserId,
                Note = "Ghi chú nội bộ 2",
                CreatedAt = confirmedAt.AddMinutes(10),
            });
            await context.SaveChangesAsync();
        }

        var spacedCode = $"  {placed.Code[..2].ToLowerInvariant()}-{placed.Code[2..8]} {placed.Code[8..].ToLowerInvariant()}  ";
        using var lookupResponse = await _customer.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest(spacedCode, "0912345678"), _jsonOptions);

        Assert.Equal(HttpStatusCode.OK, lookupResponse.StatusCode);
        var rawJson = await lookupResponse.Content.ReadAsStringAsync();

        Assert.DoesNotContain("Nguyễn Văn Bí Mật", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("0912345678", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("912 345 678", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("private-customer@example.com", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("Tỉnh Bí Mật", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("999 Đường Riêng Tư", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("Ghi chú riêng của khách", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("Ghi chú nội bộ", rawJson, StringComparison.Ordinal);
        Assert.DoesNotContain("userId", rawJson, StringComparison.OrdinalIgnoreCase);

        var tracked = JsonSerializer.Deserialize<OrderTrackingDto>(rawJson, _jsonOptions)!;
        Assert.Equal(placed.Code, tracked.Code);
        Assert.Equal(OrderStatus.Confirmed, tracked.Status);
        Assert.Equal(2, tracked.History.Count);
        Assert.Equal(OrderStatus.New, tracked.History[0].Status);
        Assert.Equal(OrderStatus.Confirmed, tracked.History[1].Status);
        Assert.Equal(confirmedAt, tracked.History[1].At);
    }

    [Fact]
    public async Task LookupWrongPhoneAndWrongCodeReturnTheSameNotFoundAsync()
    {
        var key = $"nf{NextNumber()}";
        var categoryId = await AddCategoryAsync($"NfCat {key}");
        var brandId = await AddBrandAsync($"NfBrand {key}");
        var product = await CreateProductAsync(categoryId, brandId, stock: 5, priceVnd: 700_000m);

        var request = CreateValidRequest(Guid.NewGuid(), [new(product.Id, 1)], expectedTotal: 700_000m);
        OrderTrackingDto placed;
        using (var create = await _customer.PostAsJsonAsync(_ordersPath, request, _jsonOptions))
        {
            create.EnsureSuccessStatusCode();
            placed = (await create.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
        }

        using var guest = api.CreateHttpsClient();
        using var wrongPhone = await guest.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest(placed.Code, "0988888888"), _jsonOptions);
        using var wrongCode = await guest.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest("ES260101ZZZZZ", "0912345678"), _jsonOptions);
        using var badPhone = await guest.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest(placed.Code, "123"), _jsonOptions);

        Assert.Equal(HttpStatusCode.NotFound, wrongPhone.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, wrongCode.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, badPhone.StatusCode);
        Assert.Equal(await ReadTitleAsync(wrongPhone), await ReadTitleAsync(wrongCode));
        Assert.Equal(await ReadTitleAsync(wrongPhone), await ReadTitleAsync(badPhone));
    }

    [Fact]
    public async Task BankTransferDetailsAppearOnlyWhenConfiguredAndApplicableAsync()
    {
        var key = $"bank{NextNumber()}";
        var categoryId = await AddCategoryAsync($"BankCat {key}");
        var brandId = await AddBrandAsync($"BankBrand {key}");
        var product = await CreateProductAsync(categoryId, brandId, stock: 10, priceVnd: 1_200_000m, priceUsd: 50m);

        // 1. No bank account configured -> bankTransfer is null even for a VND bankTransfer order.
        await ClearStoreBankAccountAsync();
        var unconfiguredRequest = CreateValidRequest(
            Guid.NewGuid(), [new(product.Id, 1)], expectedTotal: 1_200_000m, PaymentMethod.BankTransfer);
        using (var unconfiguredResponse = await _customer.PostAsJsonAsync(_ordersPath, unconfiguredRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Created, unconfiguredResponse.StatusCode);
            var order = (await unconfiguredResponse.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
            Assert.Null(order.BankTransfer);
        }

        // 2. Configure bank account -> VND unpaid bankTransfer order gets full details and VietQR payload.
        await SetStoreBankAccountAsync("970436", "Vietcombank", "0123456789", "cong ty eshop");

        var bankOrderId = Guid.NewGuid();
        var bankRequest = CreateValidRequest(
            bankOrderId, [new(product.Id, 2)], expectedTotal: 2_400_000m, PaymentMethod.BankTransfer);
        OrderTrackingDto bankOrder;
        using (var bankResponse = await _customer.PostAsJsonAsync(_ordersPath, bankRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Created, bankResponse.StatusCode);
            bankOrder = (await bankResponse.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
        }

        Assert.NotNull(bankOrder.BankTransfer);
        Assert.Equal("Vietcombank", bankOrder.BankTransfer.BankName);
        Assert.Equal("0123456789", bankOrder.BankTransfer.AccountNumber);
        Assert.Equal("CONG TY ESHOP", bankOrder.BankTransfer.AccountName);
        Assert.Equal(bankOrder.Total, bankOrder.BankTransfer.Amount);
        Assert.Equal(bankOrder.Code, bankOrder.BankTransfer.Content);
        Assert.Equal(
            VietQr.Build("970436", "0123456789", bankOrder.Total, bankOrder.Code),
            bankOrder.BankTransfer.QrPayload);

        // 3. COD order -> bankTransfer is null.
        var codRequest = CreateValidRequest(
            Guid.NewGuid(), [new(product.Id, 1)], expectedTotal: 1_200_000m, PaymentMethod.CashOnDelivery);
        using (var codResponse = await _customer.PostAsJsonAsync(_ordersPath, codRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Created, codResponse.StatusCode);
            var codOrder = (await codResponse.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
            Assert.Null(codOrder.BankTransfer);
        }

        // 4. Paid order -> amountDue is 0 and bankTransfer is null.
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var saved = await context.Orders.SingleAsync(item => item.RequestId == bankOrderId);
            saved.PaidAmount = saved.Total;
            saved.PaymentStatus = PaymentStatus.Paid;
            await context.SaveChangesAsync();
        }

        using (var paidLookup = await _customer.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest(bankOrder.Code, "0912345678"), _jsonOptions))
        {
            paidLookup.EnsureSuccessStatusCode();
            var tracked = (await paidLookup.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
            Assert.Equal(0m, tracked.AmountDue);
            Assert.Null(tracked.BankTransfer);
        }

        // 5. Cancelled VND bankTransfer order -> amountDue is 0 and bankTransfer is null.
        var cancelledId = Guid.NewGuid();
        var cancelledRequest = CreateValidRequest(
            cancelledId, [new(product.Id, 1)], expectedTotal: 1_200_000m, PaymentMethod.BankTransfer);
        OrderTrackingDto cancelledOrder;
        using (var cancelledResponse = await _customer.PostAsJsonAsync(_ordersPath, cancelledRequest, _jsonOptions))
        {
            cancelledResponse.EnsureSuccessStatusCode();
            cancelledOrder = (await cancelledResponse.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
        }

        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var saved = await context.Orders.SingleAsync(item => item.RequestId == cancelledId);
            saved.Status = OrderStatus.Cancelled;
            await context.SaveChangesAsync();
        }

        using (var cancelledLookup = await _customer.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest(cancelledOrder.Code, "0912345678"), _jsonOptions))
        {
            cancelledLookup.EnsureSuccessStatusCode();
            var tracked = (await cancelledLookup.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
            Assert.Equal(0m, tracked.AmountDue);
            Assert.Null(tracked.BankTransfer);
        }

        // 6. USD bankTransfer order -> bankTransfer is null (VietQR is VND-only).
        var usdCode = OrderCode.Create(DateTimeOffset.UtcNow);
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var now = DateTimeOffset.UtcNow;
            var usdOrder = new Order
            {
                RequestId = Guid.NewGuid(),
                Code = usdCode,
                Language = Language.En,
                CustomerName = "International Buyer",
                Phone = "+12025550123",
                CountryCode = "US",
                Province = "CA",
                Address = "1 Market St",
                CurrencyCode = CurrencyCode.Usd,
                PaymentMethod = PaymentMethod.BankTransfer,
                ConsentAt = now,
                CreatedAt = now,
            };
            usdOrder.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                Sku = product.Sku,
                ProductName = product.En.Name,
                Quantity = 1,
                OriginalUnitPrice = 50m,
                DiscountPercent = 0,
                UnitPrice = 50m,
            });
            usdOrder.RecalculateTotal();
            usdOrder.Logs.Add(new OrderLog { Status = OrderStatus.New, CreatedAt = now });
            context.Orders.Add(usdOrder);
            await context.SaveChangesAsync();
        }

        using var usdLookup = await _customer.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest(usdCode, "+1 202 555 0123"), _jsonOptions);
        usdLookup.EnsureSuccessStatusCode();
        var usdTracked = (await usdLookup.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
        Assert.Equal(CurrencyCode.Usd, usdTracked.Currency);
        Assert.Equal(50m, usdTracked.AmountDue);
        Assert.Null(usdTracked.BankTransfer);
    }

    [Fact]
    public async Task LastUseIsAtomicAndCancellationReturnsItAsync()
    {
        var product = await CreateProductAsync(await AddCategoryAsync("Code category"), await AddBrandAsync("Code brand"));
        var now = DateTimeOffset.UtcNow;
        using var created = await _administrator.PostAsJsonAsync(new Uri("/api/admin/discount-codes", UriKind.Relative),
            new { code = "LAST10", kind = "percent", percent = 10, startAt = now.AddDays(-1), endAt = now.AddDays(1), isActive = true, maxUses = 1 });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var path = created.Headers.Location!;
        var request = CreateValidRequest(Guid.NewGuid(), [new(product.Id, 2)], 1800000m) with { DiscountCode = " last10 " };
        using var summary = await _customer.PostAsJsonAsync(new Uri("/api/cart/summary", UriKind.Relative),
            new CartSummaryRequest(Language.Vi, CurrencyCode.Vnd, request.Items, request.DiscountCode), _jsonOptions);
        var cart = await summary.Content.ReadFromJsonAsync<CartSummaryDto>(_jsonOptions);
        Assert.Equal("LAST10", cart!.DiscountCode!.Code);
        Assert.Equal(200000, cart.CodeDiscount);
        Assert.Equal(1800000, cart.Total);

        var other = request with { RequestId = Guid.NewGuid() };
        var responses = await Task.WhenAll(_customer.PostAsJsonAsync(_ordersPath, request, _jsonOptions),
            _customer.PostAsJsonAsync(_ordersPath, other, _jsonOptions));
        using var winner = Assert.Single(responses, x => x.StatusCode == HttpStatusCode.Created);
        using var loser = Assert.Single(responses, x => x.StatusCode == HttpStatusCode.Conflict);
        var rejection = await loser.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("discountCode", rejection.GetProperty("reason").GetString());
        Assert.Equal("usedUp", rejection.GetProperty("discountCodeError").GetProperty("reason").GetString());
        Assert.Equal(2000000, rejection.GetProperty("cart").GetProperty("total").GetDecimal());
        Assert.Equal(0, await CountOrdersByRequestIdAsync(loser == responses[0] ? request.RequestId : other.RequestId));
        var tracking = await winner.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions);
        Assert.Equal("LAST10", tracking!.DiscountCode);
        Assert.Equal(200000, tracking.DiscountAmount);
        Assert.Equal(200000, Assert.Single(tracking.Items).CodeDiscount);
        Assert.Equal(1800000, tracking.Total);
        Assert.Equal(1, (await _administrator.GetFromJsonAsync<JsonElement>(path)).GetProperty("usedCount").GetInt32());

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var order = await context.Orders.SingleAsync(x => x.Code == tracking.Code);
        using var cancelled = await _administrator.PostAsJsonAsync(new Uri($"/api/admin/orders/{order.Id}/status", UriKind.Relative),
            new ChangeOrderStatusRequest(OrderStatus.Cancelled, order.Version, null, "Cancel"), _jsonOptions);
        Assert.Equal(HttpStatusCode.NoContent, cancelled.StatusCode);
        Assert.Equal(0, (await _administrator.GetFromJsonAsync<JsonElement>(path)).GetProperty("usedCount").GetInt32());
        using var deleted = await _administrator.DeleteAsync(path);
        Assert.Equal(HttpStatusCode.Conflict, deleted.StatusCode);
        Assert.Equal("inUse", (await deleted.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("reason").GetString());
    }

    private static int NextNumber() => Interlocked.Increment(ref _lastNumber);

    private static PlaceOrderRequest CreateValidRequest(
        Guid requestId,
        CartItemRequest[] items,
        decimal expectedTotal,
        PaymentMethod paymentMethod = PaymentMethod.CashOnDelivery) =>
        new(
            requestId,
            Language.Vi,
            "Nguyễn Văn A",
            "0912345678",
            "customer@example.com",
            "VN",
            "Hà Nội",
            "123 Phố Huế",
            null,
            paymentMethod,
            HasConsented: true,
            items,
            expectedTotal);

    private static string[] ReadMessages(JsonElement errors, string field) =>
        [.. errors.GetProperty(field).EnumerateArray().Select(item => item.GetString()!)];

    private static async Task<string?> ReadTitleAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.TryGetProperty("title", out var title) ? title.GetString() : null;
    }

    private async Task SetStoreBankAccountAsync(
        string bankBin, string bankName, string accountNumber, string accountName)
    {
        using var response = await _administrator.PutAsJsonAsync(
            _adminStorePath,
            new StoreSettingsDto(
                BankBin: bankBin,
                BankName: bankName,
                BankAccountNumber: accountNumber,
                BankAccountName: accountName));
        response.EnsureSuccessStatusCode();
    }

    private async Task ClearStoreBankAccountAsync()
    {
        using var response = await _administrator.PutAsJsonAsync(_adminStorePath, new StoreSettingsDto());
        response.EnsureSuccessStatusCode();
    }

    private async Task<int> CountOrdersByRequestIdAsync(Guid requestId)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        return await context.Orders.CountAsync(order => order.RequestId == requestId);
    }

    private async Task<ProductDto> CreateProductAsync(
        int categoryId,
        int brandId,
        string? sku = null,
        int stock = 10,
        bool isQuoteOnly = false,
        bool isActive = true,
        decimal priceVnd = 1_000_000m,
        decimal priceUsd = 40m,
        string? viName = null,
        string? enName = null, ProductPriceTierDto[]? tiers = null, ProductResellerPriceDto[]? prices = null)
    {
        var number = NextNumber();
        var request = new SaveProductRequest(
            sku ?? $"ORD-{number:D4}",
            categoryId,
            brandId,
            stock,
            12,
            isQuoteOnly,
            isActive,
            isQuoteOnly ? null : priceVnd,
            isQuoteOnly ? null : priceUsd,
            [],
            new(viName ?? $"Sản phẩm đơn {number}", $"san-pham-don-{number}", string.Empty),
            new(enName ?? $"Order product {number}", $"order-product-{number}", string.Empty), PriceTiers: tiers, ResellerPrices: prices);
        using var response = await _administrator.PostAsJsonAsync(
            new Uri("/api/admin/products", UriKind.Relative), request, _jsonOptions);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>(_jsonOptions))!;
    }

    private async Task<int> AddCategoryAsync(string name)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var slug = $"order-cat-{Guid.NewGuid():N}";
        var category = new Category
        {
            IsActive = true,
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = name, Slug = slug },
                new CategoryTranslation { Language = Language.En, Name = name, Slug = slug },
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
        var brand = new Brand { Name = name, Slug = $"order-brand-{Guid.NewGuid():N}" };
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
