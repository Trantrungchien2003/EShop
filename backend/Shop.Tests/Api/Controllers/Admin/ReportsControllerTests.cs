using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Products;
using Shop.Application.Reports;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class ReportsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static readonly TimeSpan _vietnam = TimeSpan.FromHours(7);

    private HttpClient _administrator = null!;

    public async Task InitializeAsync() =>
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);

    public Task DisposeAsync()
    {
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task ReportsSalesBestSellersAndLeadsOfThePeriodAsync()
    {
        var (printer, scanner) = await CreateProductsAsync();
        var leadId = await InsertLeadAsync(LeadSource.QuoteForm, At(2024, 3, 10, 9));
        await InsertLeadAsync(LeadSource.ConsultationForm, At(2024, 3, 11, 9));

        // Completed in VND with shipping, from the quote request.
        await InsertOrderAsync(
            At(2024, 3, 10, 10), OrderStatus.Completed, CurrencyCode.Vnd, shipping: 30_000m, paid: 230_000m, leadId,
            (printer, 2, 100_000m));
        // Cancelled: counted, but sells nothing.
        await InsertOrderAsync(
            At(2024, 3, 10, 11), OrderStatus.Cancelled, CurrencyCode.Vnd, shipping: null, paid: 0m, null,
            (printer, 5, 100_000m));
        // 00:30 on 11 March in Vietnam is still 10 March in UTC.
        await InsertOrderAsync(
            At(2024, 3, 11, 0, 30), OrderStatus.New, CurrencyCode.Usd, shipping: null, paid: 0m, null,
            (scanner, 1, 40m));
        // Outside the period.
        await InsertOrderAsync(
            At(2024, 3, 9, 23, 59), OrderStatus.Completed, CurrencyCode.Vnd, shipping: null, paid: 0m, null,
            (printer, 9, 100_000m));

        var report = await GetReportAsync("?from=2024-03-10&to=2024-03-11");

        Assert.Equal(new DateOnly(2024, 3, 10), report.From);
        Assert.Equal(new DateOnly(2024, 3, 11), report.To);
        Assert.Equal(
            new CurrencySalesDto(CurrencyCode.Vnd, 1, 230_000m, 30_000m, 0, 0m, 230_000m),
            report.Sales.Single(sales => sales.Currency == CurrencyCode.Vnd));
        Assert.Equal(
            new CurrencySalesDto(CurrencyCode.Usd, 0, 0m, 0m, 1, 40m, 0m),
            report.Sales.Single(sales => sales.Currency == CurrencyCode.Usd));
        Assert.Equal(new OrderStatusCountsDto(1, 0, 0, 1, 1), report.Orders);
        Assert.Equal(
            [new DailySalesDto(new(2024, 3, 10), 2, 230_000m, 0m), new DailySalesDto(new(2024, 3, 11), 1, 0m, 0m)],
            report.Days);
        Assert.Equal(2, report.BestSellers.Count);
        Assert.Equal((printer.Id, 2, 200_000m), (report.BestSellers[0].ProductId, report.BestSellers[0].Quantity, report.BestSellers[0].SalesVnd));
        Assert.Equal(printer.Vi.Name, report.BestSellers[0].Name);
        Assert.Equal((scanner.Id, 1, 40m), (report.BestSellers[1].ProductId, report.BestSellers[1].Quantity, report.BestSellers[1].SalesUsd));
        Assert.Equal(2, report.Leads.Total);
        Assert.Equal(1, report.Leads.Converted);
    }

    [Fact]
    public async Task WithoutDatesTheReportCoversTheLast30DaysAsync()
    {
        var report = await GetReportAsync(string.Empty);

        var today = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(_vietnam).DateTime);
        Assert.Equal(today, report.To);
        Assert.Equal(today.AddDays(-29), report.From);
        Assert.Equal(30, report.Days.Count);
    }

    [Theory]
    [InlineData("?from=2024-03-11&to=2024-03-10", "from")]
    [InlineData("?from=2023-01-01&to=2024-03-10", "to")]
    public async Task RefusesAWrongPeriodAsync(string query, string field)
    {
        using var response = await _administrator.GetAsync(new Uri($"/api/admin/reports/sales{query}", UriKind.Relative));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.True(body.RootElement.GetProperty("errors").TryGetProperty(field, out _));
    }

    [Fact]
    public async Task SalesStaffCannotSeeReportsAsync()
    {
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);

        using var response = await sales.GetAsync(new Uri("/api/admin/reports/sales", UriKind.Relative));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    private static DateTimeOffset At(int year, int month, int day, int hour, int minute = 0) =>
        new(year, month, day, hour, minute, 0, _vietnam);

    private async Task<SalesReportDto> GetReportAsync(string query)
    {
        using var response = await _administrator.GetAsync(new Uri($"/api/admin/reports/sales{query}", UriKind.Relative));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<SalesReportDto>(_jsonOptions))!;
    }

    private async Task<(ProductDto Printer, ProductDto Scanner)> CreateProductsAsync()
    {
        int categoryId, brandId;
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var key = Guid.NewGuid().ToString("N");
            var category = new Category
            {
                IsActive = true,
                Translations =
                {
                    new CategoryTranslation { Language = Language.Vi, Name = $"Báo cáo {key}", Slug = $"report-{key}" },
                    new CategoryTranslation { Language = Language.En, Name = $"Report {key}", Slug = $"report-{key}" },
                },
            };
            var brand = new Brand { Name = $"ReportBrand {key}", Slug = $"report-brand-{key}" };
            context.Categories.Add(category);
            context.Brands.Add(brand);
            await context.SaveChangesAsync();
            (categoryId, brandId) = (category.Id, brand.Id);
        }

        return (await CreateProductAsync(categoryId, brandId, "REPORT-PRN"), await CreateProductAsync(categoryId, brandId, "REPORT-SCN"));
    }

    private async Task<ProductDto> CreateProductAsync(int categoryId, int brandId, string sku)
    {
        var slug = sku.ToLowerInvariant();
        var request = new SaveProductRequest(
            sku,
            categoryId,
            brandId,
            10,
            12,
            false,
            true,
            100_000m,
            40m,
            [],
            new($"Máy báo cáo {sku}", $"may-{slug}", string.Empty),
            new($"Report machine {sku}", $"machine-{slug}", string.Empty));
        using var response = await _administrator.PostAsJsonAsync(new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<int> InsertLeadAsync(LeadSource source, DateTimeOffset createdAt)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var lead = new Lead
        {
            RequestId = Guid.NewGuid(),
            Language = Language.Vi,
            Name = "Khách báo cáo",
            Phone = "0912345678",
            CountryCode = "VN",
            Source = source,
            ConsentAt = createdAt,
            CreatedAt = createdAt,
        };
        context.Leads.Add(lead);
        await context.SaveChangesAsync();
        return lead.Id;
    }

    private async Task InsertOrderAsync(
        DateTimeOffset createdAt,
        OrderStatus status,
        CurrencyCode currency,
        decimal? shipping,
        decimal paid,
        int? leadId,
        params (ProductDto Product, int Quantity, decimal Price)[] lines)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var order = new Order
        {
            RequestId = Guid.NewGuid(),
            Code = OrderCode.Create(createdAt),
            Language = Language.Vi,
            CustomerName = "Khách báo cáo",
            Phone = "0912345678",
            CountryCode = currency == CurrencyCode.Vnd ? "VN" : "US",
            Province = "Hà Nội",
            Address = "1 Phố Thử",
            CurrencyCode = currency,
            PaymentMethod = PaymentMethod.BankTransfer,
            ConsentAt = createdAt,
            CreatedAt = createdAt,
            Status = status,
            ShippingFee = shipping,
            PaidAmount = paid,
            LeadId = leadId,
        };
        foreach (var (product, quantity, price) in lines)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                Sku = product.Sku,
                ProductName = "Tên lúc đặt",
                Quantity = quantity,
                OriginalUnitPrice = price,
                UnitPrice = price,
            });
        }

        order.RecalculateTotal();
        context.Orders.Add(order);
        await context.SaveChangesAsync();
    }
}
