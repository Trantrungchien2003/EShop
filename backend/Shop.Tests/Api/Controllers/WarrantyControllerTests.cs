using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Domain.Stock;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class WarrantyControllerTests(WarrantyControllerTests.WarrantyFixture api)
    : IClassFixture<WarrantyControllerTests.WarrantyFixture>
{
    private static readonly Uri _lookup = new("/api/warranty/lookup", UriKind.Relative);

    [Fact]
    public async Task CompletionIssuesOneWarrantyPerEligibleSerialAndLookupsUseVietnamDatesAsync()
    {
        using var guest = api.CreateHttpsClient();
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var order = await CreateShippingOrderAsync(context, api.Clock.GetUtcNow().AddDays(-2));

        foreach (var serialNumber in new[] { "UNKNOWN", "A!", "IN-STOCK", "A" })
        {
            using var response = await guest.PostAsJsonAsync(_lookup, new { serialNumber, language = "vi" });
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        using var completed = await sales.PostAsJsonAsync(new Uri($"/api/admin/orders/{order.Id}/status", UriKind.Relative),
            new { order.Version, status = "completed" });
        Assert.Equal(HttpStatusCode.NoContent, completed.StatusCode);

        var warranties = await context.Warranties.ToListAsync();
        var coveredItem = order.Items.Single(item => item.WarrantyMonths == 12);
        Assert.Equal(coveredItem.Serials.Select(serial => serial.Id).Order(), warranties.Select(row => row.SerialId).Order());
        Assert.Equal(2, warranties.Count);
        Assert.All(warranties, row =>
        {
            Assert.Equal(coveredItem.Id, row.OrderItemId);
            Assert.Equal(api.Clock.GetUtcNow(), row.CreatedAt);
        });

        using var noWarranty = await guest.PostAsJsonAsync(_lookup, new { serialNumber = "ZERO", language = "vi" });
        Assert.Equal(HttpStatusCode.NotFound, noWarranty.StatusCode);
        using var numericLanguage = await guest.PostAsJsonAsync(_lookup, new { serialNumber = "A", language = 0 });
        Assert.Equal(HttpStatusCode.BadRequest, numericLanguage.StatusCode);
        var staff = await sales.GetFromJsonAsync<JsonElement>(new Uri("/api/admin/serials/A", UriKind.Relative));
        var warranty = staff.GetProperty("warranty");
        Assert.Equal(["endDate", "isCovered", "startDate"],
            warranty.EnumerateObject().Select(property => property.Name).Order(StringComparer.Ordinal));
        Assert.Equal("2026-12-23", warranty.GetProperty("startDate").GetString());
        Assert.Equal("2027-12-22", warranty.GetProperty("endDate").GetString());
        Assert.True(warranty.GetProperty("isCovered").GetBoolean());

        foreach (var (language, name) in new[] { ("vi", "Máy in mới"), ("en", "Current printer") })
        {
            using var response = await guest.PostAsJsonAsync(_lookup, new { serialNumber = " a ", language });
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var result = await response.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal(["endDate", "isCovered", "productName", "serialNumber", "sku", "startDate"],
                result.EnumerateObject().Select(property => property.Name).Order(StringComparer.Ordinal));
            Assert.Equal("A", result.GetProperty("serialNumber").GetString());
            Assert.Equal("PRINTER", result.GetProperty("sku").GetString());
            Assert.Equal(name, result.GetProperty("productName").GetString());
            Assert.Equal("2026-12-23", result.GetProperty("startDate").GetString());
            Assert.Equal("2027-12-22", result.GetProperty("endDate").GetString());
            Assert.True(result.GetProperty("isCovered").GetBoolean());
        }

        // Still December 22 in UTC, already December 23 in Vietnam.
        api.Clock.Now = api.Clock.Now.AddYears(1);
        using var expired = await guest.PostAsJsonAsync(_lookup, new { serialNumber = "B", language = "en" });
        expired.EnsureSuccessStatusCode();
        Assert.False((await expired.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("isCovered").GetBoolean());
    }

    internal static async Task<Order> CreateShippingOrderAsync(ShopDbContext context, DateTimeOffset now)
    {
        var product = new Product
        {
            Sku = "PRINTER",
            Category = new Category(),
            Brand = new Brand { Name = "Brand", Slug = "brand" },
            TracksSerials = true,
            WarrantyMonths = 24,
            Translations =
            {
                new ProductTranslation { Language = Language.Vi, Name = "Máy in mới", Slug = "may-in" },
                new ProductTranslation { Language = Language.En, Name = "Current printer", Slug = "printer" },
            },
        };
        var order = new Order
        {
            RequestId = Guid.NewGuid(),
            Code = OrderCode.Create(now),
            Language = Language.Vi,
            CustomerName = "Private customer",
            Phone = "0912345678",
            Email = "private@example.com",
            CountryCode = "VN",
            Province = "Private province",
            Address = "Private address",
            CurrencyCode = CurrencyCode.Vnd,
            PaymentMethod = PaymentMethod.CashOnDelivery,
            Status = OrderStatus.Shipping,
            CreatedAt = now,
            ConsentAt = now,
        };
        OrderItem Line(int months, int quantity) => new()
        {
            Product = product,
            Sku = product.Sku,
            ProductName = "Original name",
            Quantity = quantity,
            WarrantyMonths = months,
            OriginalUnitPrice = 10000,
            UnitPrice = 10000,
        };
        var covered = Line(12, 2);
        var uncovered = Line(0, 1);
        order.Items.Add(covered);
        order.Items.Add(uncovered);
        order.RecalculateTotal();
        context.Orders.Add(order);
        await context.SaveChangesAsync();

        var userId = await context.Users.Select(user => user.Id).FirstAsync();
        var receipt = product.ReceiveStock(4, null, userId, now);
        product.DeductStock(3, order.Id, userId, now);
        foreach (var (number, item) in new[] { ("A", covered), ("B", covered), ("ZERO", uncovered) })
        {
            var serial = Serial.Receive(number, receipt);
            serial.Assign(item);
            context.Serials.Add(serial);
        }

        context.Serials.Add(Serial.Receive("IN-STOCK", receipt));
        await context.SaveChangesAsync();
        return order;
    }

    public sealed class WarrantyFixture : ApiFixture
    {
        public TestClock Clock { get; } = new();

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.ConfigureTestServices(services => services.AddSingleton<TimeProvider>(Clock));
        }
    }

    public sealed class TestClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = new(2026, 12, 22, 23, 30, 0, TimeSpan.Zero);

        public override DateTimeOffset GetUtcNow() => Now;
    }
}
