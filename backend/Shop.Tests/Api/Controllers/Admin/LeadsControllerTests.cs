using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Common;
using Shop.Application.Leads;
using Shop.Application.Orders;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Infrastructure;
using Shop.Infrastructure.Persistence;
using Shop.Infrastructure.Users;

namespace Shop.Tests.Api.Controllers.Admin;

public class LeadsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _publicLeadsPath = new("/api/leads", UriKind.Relative);

    private static readonly Uri _adminLeadsPath = new("/api/admin/leads", UriKind.Relative);

    private static readonly Uri _orderProductsPath = new("/api/admin/order-products", UriKind.Relative);

    private static readonly Uri _lookupPath = new("/api/orders/lookup", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _anonymous = null!;

    private HttpClient _sales = null!;

    private HttpClient _administrator = null!;

    private HttpClient _warehouse = null!;

    private int _categoryId;

    private int _brandId;

    public async Task InitializeAsync()
    {
        _anonymous = api.CreateHttpsClient();
        _sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        _warehouse = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        (_categoryId, _brandId) = await AddCategoryAndBrandAsync();
    }

    public Task DisposeAsync()
    {
        _anonymous.Dispose();
        _sales.Dispose();
        _administrator.Dispose();
        _warehouse.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task OrderFromLeadValidatesQuoteAndFixedPricesUsesSalePriceHandlesUsdAndVndAndCanBeLookedUpAsync()
    {
        var now = DateTimeOffset.UtcNow;
        var quoteProduct = await CreateProductAsync(isQuoteOnly: true, stock: 0);
        var fixedOnSale = await CreateProductAsync(isQuoteOnly: false, stock: 0, priceVnd: 1_290_000m, priceUsd: 52m);
        var hiddenProduct = await CreateProductAsync(isQuoteOnly: false, isActive: false, stock: 5);
        await InsertDiscountAsync(fixedOnSale.Id, 20, now.AddHours(-1), now.AddDays(1));

        // Create a lead in English for US delivery.
        var leadId = await SubmitLeadAsync(
            name: "Alice International",
            phone: "+1 202 555 0144",
            email: "alice@example.com",
            countryCode: "US",
            language: Language.En,
            productId: quoteProduct.Id,
            quantity: 3);
        var lead = await GetLeadAsync(leadId);

        // 1. Quote-only without price, fixed-price with price, hidden product -> all reported under items[i].*
        var badItems = new CreateOrderFromLeadRequest(
            Guid.NewGuid(),
            lead.Version,
            "Alice International",
            "+1 202 555 0144",
            "alice@example.com",
            "US",
            "California",
            "100 Market St",
            null,
            PaymentMethod.BankTransfer,
            [
                new(quoteProduct.Id, 2, UnitPrice: null),
                new(fixedOnSale.Id, 1, UnitPrice: 40m),
                new(hiddenProduct.Id, 1, UnitPrice: null),
            ]);
        using (var badResponse = await _sales.PostAsJsonAsync(OrderPath(leadId), badItems, _jsonOptions))
        {
            var fields = await ReadErrorFieldsAsync(badResponse);
            Assert.Contains("items[0].unitPrice", fields);
            Assert.Contains("items[1].unitPrice", fields);
            Assert.Contains("items[2].productId", fields);
        }

        // 2. VND decimals are refused for VN orders.
        var vndDecimals = badItems with
        {
            RequestId = Guid.NewGuid(),
            CountryCode = "VN",
            Items = [new(quoteProduct.Id, 1, UnitPrice: 1_500_000.50m)],
        };
        using (var decimalResponse = await _sales.PostAsJsonAsync(OrderPath(leadId), vndDecimals, _jsonOptions))
        {
            Assert.Equal(["items[0].unitPrice"], await ReadErrorFieldsAsync(decimalResponse));
        }

        // 3. Valid US/USD order with quote-only + fixed-price on sale (even with 0 stock -> allowed at creation!).
        var expectedFixedSaleUsd = SalePrice.Calculate(CurrencyCode.Usd, 52m, 20);
        var validOrderRequest = new CreateOrderFromLeadRequest(
            Guid.NewGuid(),
            lead.Version,
            "Alice International",
            "+1 202 555 0144",
            "alice@example.com",
            "US",
            "California",
            "100 Market St",
            "Air freight",
            PaymentMethod.BankTransfer,
            [
                new(quoteProduct.Id, 2, UnitPrice: 199.95m),
                new(fixedOnSale.Id, 1, UnitPrice: null),
            ]);

        CreatedOrderDto created;
        using (var response = await _sales.PostAsJsonAsync(OrderPath(leadId), validOrderRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            created = (await response.Content.ReadFromJsonAsync<CreatedOrderDto>(_jsonOptions))!;
        }

        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            await context.Products.Where(product => product.Id == quoteProduct.Id || product.Id == fixedOnSale.Id)
                .ExecuteUpdateAsync(update => update.SetProperty(product => product.WarrantyMonths, 0));
        }

        var orderDetail = (await _sales.GetFromJsonAsync<AdminOrderDetailDto>(
            new Uri($"/api/admin/orders/{created.Id}", UriKind.Relative), _jsonOptions))!;
        Assert.All(orderDetail.Items, item => Assert.Equal(12, item.WarrantyMonths));
        Assert.Equal(leadId, orderDetail.LeadId);
        Assert.Equal(Language.En, orderDetail.Language);
        Assert.Equal(CurrencyCode.Usd, orderDetail.Currency);
        Assert.Equal((199.95m * 2) + expectedFixedSaleUsd, orderDetail.Total);
        Assert.Equal(20, orderDetail.Items[1].DiscountPercent);
        Assert.Equal(expectedFixedSaleUsd, orderDetail.Items[1].UnitPrice);

        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var dbOrder = await context.Orders.SingleAsync(item => item.Id == created.Id);
            Assert.Equal(lead.ConsentAt, dbOrder.ConsentAt);
        }

        var convertedLead = await GetLeadAsync(leadId);
        Assert.Equal(LeadStatus.Converted, convertedLead.Status);
        Assert.NotNull(convertedLead.Order);
        Assert.Equal((created.Id, created.Code, OrderStatus.New),
            (convertedLead.Order.Id, convertedLead.Order.Code, convertedLead.Order.Status));

        // Customer can look up the order by code and phone.
        using (var lookup = await _anonymous.PostAsJsonAsync(
            _lookupPath, new LookUpOrderRequest(created.Code, "+1 (202) 555-0144"), _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.OK, lookup.StatusCode);
            var tracking = (await lookup.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!;
            Assert.Equal(created.Code, tracking.Code);
            Assert.Equal(CurrencyCode.Usd, tracking.Currency);
        }

        // Second order on an active converted lead is refused with 409 alreadyConverted.
        using (var duplicateOrder = await _sales.PostAsJsonAsync(
            OrderPath(leadId),
            validOrderRequest with { RequestId = Guid.NewGuid(), Version = convertedLead.Version },
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Conflict, duplicateOrder.StatusCode);
            using var doc = JsonDocument.Parse(await duplicateOrder.Content.ReadAsStringAsync());
            Assert.Equal("alreadyConverted", doc.RootElement.GetProperty("reason").GetString());
        }

        // Cancel the first order -> creating a second order from the same lead is allowed again!
        using (var cancel = await _sales.PostAsJsonAsync(
            new Uri($"/api/admin/orders/{created.Id}/status", UriKind.Relative),
            new ChangeOrderStatusRequest(OrderStatus.Cancelled, orderDetail.Version, null, "Đổi cấu hình"),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, cancel.StatusCode);
        }

        using var refused = await _sales.DeleteAsync(LeadPath(leadId));
        Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);
        Assert.Equal("hasOrder", (await refused.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("reason").GetString());

        var leadBeforeSecond = await GetLeadAsync(leadId);
        using var secondOrder = await _sales.PostAsJsonAsync(
            OrderPath(leadId),
            validOrderRequest with { RequestId = Guid.NewGuid(), Version = leadBeforeSecond.Version },
            _jsonOptions);
        Assert.Equal(HttpStatusCode.Created, secondOrder.StatusCode);
        var replacement = (await secondOrder.Content.ReadFromJsonAsync<CreatedOrderDto>(_jsonOptions))!;
        Assert.NotEqual(created.Id, replacement.Id);
    }

    [Fact]
    public async Task LeadUpdateSearchCountsAssigneesAndConvertedStatusLockWorkAsync()
    {
        var key = NextNumber();
        var leadId = await SubmitLeadAsync(
            name: $"Đỗ Minh Quân {key}",
            phone: "0987 654 321",
            email: $"quan{key}@example.com",
            countryCode: "VN",
            language: Language.Vi,
            productId: null,
            quantity: null);

        // Create a locked Sales account and verify assignees excludes it and excludes Warehouse.
        var lockedEmail = $"locked-sales-{key}@example.com";
        await api.Services.SetUpStaffAccountAsync(lockedEmail, RoleNames.Sales);
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
            var lockedUser = (await userManager.FindByEmailAsync(lockedEmail))!;
            await userManager.SetLockoutEndDateAsync(lockedUser, DateTimeOffset.UtcNow.AddDays(1));
        }

        var assignees = (await _sales.GetFromJsonAsync<StaffUserDto[]>(
            new Uri("/api/admin/leads/assignees", UriKind.Relative), _jsonOptions))!;
        Assert.Contains(assignees, user => user.Email == ApiFixture.EmailFor(RoleNames.Sales));
        Assert.Contains(assignees, user => user.Email == ApiFixture.EmailFor(RoleNames.Administrator));
        Assert.DoesNotContain(assignees, user => user.Email == ApiFixture.EmailFor(RoleNames.Warehouse));
        Assert.DoesNotContain(assignees, user => user.Email == lockedEmail);

        var salesUser = Assert.Single(assignees, user => user.Email == ApiFixture.EmailFor(RoleNames.Sales));
        var opened = await GetLeadAsync(leadId);

        using (var updated = await _sales.PutAsJsonAsync(
            LeadPath(leadId),
            new UpdateLeadRequest(LeadStatus.Contacted, salesUser.Id, "Đã gọi báo giá", opened.Version),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, updated.StatusCode);
        }

        // Outdated version gets 412.
        using (var stale = await _sales.PutAsJsonAsync(
            LeadPath(leadId),
            new UpdateLeadRequest(LeadStatus.Closed, null, null, opened.Version),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
        }

        // Search ignores accents and finds lead by name, phone or email; filters by status and assignee.
        var byName = (await _sales.GetFromJsonAsync<PagedResult<AdminLeadSummaryDto>>(
            new Uri($"/api/admin/leads?search={Uri.EscapeDataString($"do quan {key}")}&status=contacted&assignedToId={salesUser.Id}", UriKind.Relative),
            _jsonOptions))!;
        var summary = Assert.Single(byName.Items);
        Assert.Equal(leadId, summary.Id);
        Assert.Equal(salesUser.Email, summary.AssignedTo!.Email);

        var counts = (await _sales.GetFromJsonAsync<LeadCountsDto>(
            new Uri("/api/admin/leads/counts", UriKind.Relative), _jsonOptions))!;
        Assert.True(counts.Contacted >= 1);

        // Convert the lead -> status cannot be changed away from Converted, but assignee & staffNote can.
        var fixedProduct = await CreateProductAsync(isQuoteOnly: false, stock: 5);
        var beforeConvert = await GetLeadAsync(leadId);
        using (var order = await _sales.PostAsJsonAsync(
            OrderPath(leadId),
            new CreateOrderFromLeadRequest(
                Guid.NewGuid(),
                beforeConvert.Version,
                "Đỗ Minh Quân",
                "0987654321",
                null,
                "VN",
                "Hà Nội",
                "123 Phố Huế",
                null,
                PaymentMethod.CashOnDelivery,
                [new(fixedProduct.Id, 1, null)]),
            _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Created, order.StatusCode);
        }

        var converted = await GetLeadAsync(leadId);
        using (var badStatus = await _sales.PutAsJsonAsync(
            LeadPath(leadId),
            new UpdateLeadRequest(LeadStatus.Closed, salesUser.Id, "Đóng", converted.Version),
            _jsonOptions))
        {
            Assert.Equal(["status"], await ReadErrorFieldsAsync(badStatus));
        }

        using var updateNoteOnly = await _sales.PutAsJsonAsync(
            LeadPath(leadId),
            new UpdateLeadRequest(LeadStatus.Converted, null, "Ghi chú sau chuyển đổi", converted.Version),
            _jsonOptions);
        Assert.Equal(HttpStatusCode.NoContent, updateNoteOnly.StatusCode);
    }

    [Fact]
    public async Task OrderProductsReturnsOnlyVisibleProductsWithSalesAndStockForSalesStaffAsync()
    {
        var key = $"OP{NextNumber()}";
        var visible = await CreateProductAsync(isQuoteOnly: false, stock: 7, sku: $"{key}-VIS", priceVnd: 1_000_000m, priceUsd: 40m);
        var quoteOnly = await CreateProductAsync(isQuoteOnly: true, stock: 3, sku: $"{key}-QTE");
        var hidden = await CreateProductAsync(isQuoteOnly: false, isActive: false, stock: 9, sku: $"{key}-HID");
        var now = DateTimeOffset.UtcNow;
        await InsertDiscountAsync(visible.Id, 10, now.AddHours(-1), now.AddDays(1));

        var results = (await _sales.GetFromJsonAsync<OrderProductOptionDto[]>(
            new Uri($"{_orderProductsPath}?search={key}&language=vi", UriKind.Relative), _jsonOptions))!;

        Assert.Equal(2, results.Length);
        Assert.DoesNotContain(results, item => item.Id == hidden.Id);

        var visOption = Assert.Single(results, item => item.Id == visible.Id);
        Assert.Equal((1_000_000m, 40m, 900_000m, 36m, 7),
            (visOption.PriceVnd, visOption.PriceUsd, visOption.SalePriceVnd, visOption.SalePriceUsd, visOption.Stock));

        var quoteOption = Assert.Single(results, item => item.Id == quoteOnly.Id);
        Assert.True(quoteOption.IsQuoteOnly);
        Assert.Null(quoteOption.PriceVnd);
        Assert.Null(quoteOption.SalePriceVnd);
        Assert.Equal(3, quoteOption.Stock);
    }

    [Fact]
    public async Task AccessRulesDenyAnonymousAndWarehouseOnEveryAdminLeadsAndOrderProductsEndpointAsync()
    {
        var version = new byte[] { 1, 2, 3, 4 };
        await AssertAccessDeniedAsync(_anonymous, HttpStatusCode.Unauthorized);
        await AssertAccessDeniedAsync(_warehouse, HttpStatusCode.Forbidden);

        async Task AssertAccessDeniedAsync(HttpClient client, HttpStatusCode expected)
        {
            using var list = await client.GetAsync(_adminLeadsPath);
            using var counts = await client.GetAsync(new Uri("/api/admin/leads/counts", UriKind.Relative));
            using var assignees = await client.GetAsync(new Uri("/api/admin/leads/assignees", UriKind.Relative));
            using var detail = await client.GetAsync(LeadPath(1));
            using var update = await client.PutAsJsonAsync(
                LeadPath(1), new UpdateLeadRequest(LeadStatus.Contacted, null, null, version), _jsonOptions);
            using var order = await client.PostAsJsonAsync(
                OrderPath(1),
                new CreateOrderFromLeadRequest(
                    Guid.NewGuid(), version, "Test", "0912345678", null, "VN", "HN", "123 St", null,
                    PaymentMethod.CashOnDelivery, [new(1, 1, null)]),
                _jsonOptions);
            using var orderProducts = await client.GetAsync(_orderProductsPath);

            Assert.All(
                [list, counts, assignees, detail, update, order, orderProducts],
                response => Assert.Equal(expected, response.StatusCode));
        }
    }

    private static int NextNumber() => Interlocked.Increment(ref _lastNumber);

    [Fact]
    public async Task SalesCanDeleteAnUnconvertedLeadAsync()
    {
        var id = await SubmitLeadAsync("Delete lead", "0987654321", "remove@example.com", "VN", Language.Vi, null, null);
        Assert.Equal(HttpStatusCode.Forbidden, (await _warehouse.DeleteAsync(LeadPath(id))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await _sales.DeleteAsync(LeadPath(id))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _sales.GetAsync(LeadPath(id))).StatusCode);
    }

    private static Uri LeadPath(int id) => new($"/api/admin/leads/{id}", UriKind.Relative);

    private static Uri OrderPath(int id) => new($"/api/admin/leads/{id}/order", UriKind.Relative);

    private static async Task<string[]> ReadErrorFieldsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return [.. problem.GetProperty("errors").EnumerateObject().Select(item => item.Name)];
    }

    private async Task<AdminLeadDetailDto> GetLeadAsync(int id) =>
        (await _sales.GetFromJsonAsync<AdminLeadDetailDto>(LeadPath(id), _jsonOptions))!;

    private async Task<int> SubmitLeadAsync(
        string name,
        string? phone,
        string? email,
        string countryCode,
        Language language,
        int? productId,
        int? quantity)
    {
        var requestId = Guid.NewGuid();
        using var response = await _anonymous.PostAsJsonAsync(
            _publicLeadsPath,
            new SubmitLeadRequest(
                requestId,
                language,
                LeadSource.QuoteForm,
                name,
                phone,
                email,
                countryCode,
                productId,
                quantity,
                "Please send quote",
                HasConsented: true,
                Website: null),
            _jsonOptions);
        response.EnsureSuccessStatusCode();

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        return await context.Leads
            .Where(lead => lead.RequestId == requestId)
            .Select(lead => lead.Id)
            .SingleAsync();
    }

    private async Task<ProductDto> CreateProductAsync(
        bool isQuoteOnly,
        bool isActive = true,
        int stock = 10,
        string? sku = null,
        decimal priceVnd = 1_000_000m,
        decimal priceUsd = 40m)
    {
        var number = NextNumber();
        var request = new SaveProductRequest(
            sku ?? $"ALEAD-{number:D4}",
            _categoryId,
            _brandId,
            stock,
            12,
            isQuoteOnly,
            isActive,
            isQuoteOnly ? null : priceVnd,
            isQuoteOnly ? null : priceUsd,
            [],
            new($"Sản phẩm lead {number}", $"san-pham-lead-{number}", string.Empty),
            new($"Admin lead product {number}", $"admin-lead-product-{number}", string.Empty));
        using var response = await _administrator.PostAsJsonAsync(
            new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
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

    private async Task<(int CategoryId, int BrandId)> AddCategoryAndBrandAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var key = Guid.NewGuid().ToString("N");
        var category = new Category
        {
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = key, Slug = key },
                new CategoryTranslation { Language = Language.En, Name = key, Slug = key },
            },
        };
        var brand = new Brand { Name = key, Slug = key };
        context.AddRange(category, brand);
        await context.SaveChangesAsync();
        return (category.Id, brand.Id);
    }
}
