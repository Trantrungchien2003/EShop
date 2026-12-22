using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class BestSellersControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static int _lastNumber;

    private HttpClient _customer = null!;

    private HttpClient _administrator = null!;

    private int _categoryId;

    private int _brandId;

    public async Task InitializeAsync()
    {
        _customer = api.CreateHttpsClient();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        (_categoryId, _brandId) = await AddCategoryAndBrandAsync();
    }

    public Task DisposeAsync()
    {
        _customer.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task BestSellersRanksByPiecesSoldAndExcludesCancelledOldAndHiddenProductsAsync()
    {
        var top = await CreateProductAsync(isActive: true, viName: "Bán chạy nhất", enName: "Top seller");
        var second = await CreateProductAsync(isActive: true, viName: "Bán chạy nhì", enName: "Second seller");
        var cancelledOnly = await CreateProductAsync(isActive: true);
        var oldOrderOnly = await CreateProductAsync(isActive: true);
        var hidden = await CreateProductAsync(isActive: false);

        var now = DateTimeOffset.UtcNow;
        await InsertOrderAsync(OrderStatus.Completed, now.AddDays(-5), (top.Id, top.Sku, 10));
        await InsertOrderAsync(OrderStatus.New, now.AddDays(-1), (top.Id, top.Sku, 2), (second.Id, second.Sku, 5));
        await InsertOrderAsync(OrderStatus.Cancelled, now.AddDays(-1), (cancelledOnly.Id, cancelledOnly.Sku, 50));
        await InsertOrderAsync(OrderStatus.Completed, now.AddDays(-95), (oldOrderOnly.Id, oldOrderOnly.Sku, 40));
        await InsertOrderAsync(OrderStatus.Completed, now.AddDays(-2), (hidden.Id, hidden.Sku, 99));

        var vi = (await _customer.GetFromJsonAsync<ProductCardDto[]>(
            new Uri("/api/products/best-sellers?language=vi&count=12", UriKind.Relative)))!;
        Assert.Equal([top.Id, second.Id], vi.Select(card => card.Id));
        Assert.Equal(["Bán chạy nhất", "Bán chạy nhì"], vi.Select(card => card.Name));

        var enTopOne = (await _customer.GetFromJsonAsync<ProductCardDto[]>(
            new Uri("/api/products/best-sellers?language=en&count=1", UriKind.Relative)))!;
        var only = Assert.Single(enTopOne);
        Assert.Equal((top.Id, "Top seller"), (only.Id, only.Name));

        using var zeroCount = await _customer.GetAsync(
            new Uri("/api/products/best-sellers?language=vi&count=0", UriKind.Relative));
        using var tooMany = await _customer.GetAsync(
            new Uri("/api/products/best-sellers?language=vi&count=13", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadRequest, zeroCount.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, tooMany.StatusCode);
    }

    private async Task InsertOrderAsync(
        OrderStatus status, DateTimeOffset createdAt, params (int ProductId, string Sku, int Quantity)[] items)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var order = new Order
        {
            RequestId = Guid.NewGuid(),
            Code = OrderCode.Create(createdAt),
            Language = Language.Vi,
            CustomerName = "Khách mua",
            Phone = "0912345678",
            CountryCode = "VN",
            Province = "Hà Nội",
            Address = "123 Phố Huế",
            CurrencyCode = CurrencyCode.Vnd,
            PaymentMethod = PaymentMethod.CashOnDelivery,
            Status = status,
            ConsentAt = createdAt,
            CreatedAt = createdAt,
        };
        foreach (var (productId, sku, quantity) in items)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = productId,
                Sku = sku,
                ProductName = sku,
                Quantity = quantity,
                OriginalUnitPrice = 500_000m,
                DiscountPercent = 0,
                UnitPrice = 500_000m,
            });
        }

        order.RecalculateTotal();
        order.Logs.Add(new OrderLog { Kind = OrderLogKind.Status, Status = status, CreatedAt = createdAt });
        context.Orders.Add(order);
        await context.SaveChangesAsync();
    }

    private async Task<ProductDto> CreateProductAsync(
        bool isActive, string? viName = null, string? enName = null)
    {
        var number = Interlocked.Increment(ref _lastNumber);
        var request = new SaveProductRequest(
            $"BEST-{number:D4}",
            _categoryId,
            _brandId,
            20,
            12,
            false,
            isActive,
            500_000m,
            20m,
            [],
            new(viName ?? $"Bán chạy {number}", $"ban-chay-{number}", string.Empty),
            new(enName ?? $"Best seller {number}", $"best-seller-{number}", string.Empty));
        using var response = await _administrator.PostAsJsonAsync(
            new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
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
