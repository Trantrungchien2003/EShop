using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class ProductAccessoriesControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _productsPath = new("/api/admin/products", UriKind.Relative);

    private static int _lastNumber;

    private HttpClient _client = null!;

    private int _categoryId;

    private int _brandId;

    public async Task InitializeAsync()
    {
        _client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        (_categoryId, _brandId) = await AddCategoryAndBrandAsync();
    }

    public Task DisposeAsync()
    {
        _client.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task AccessoriesKeepDisplayOrderAreOneWayAndCanBeClearedAsync()
    {
        var main = await CreateProductAsync();
        var first = await CreateProductAsync(viName: "Cuộn giấy in nhiệt");
        var second = await CreateProductAsync(viName: "Chân đế máy quét", isActive: false);
        await AddImageAsync(first.Id, "/images/paper-roll.webp");

        var saved = await SetAccessoriesAsync(main.Id, second.Id, first.Id);

        Assert.Equal(
            [
                new ProductAccessoryDto(second.Id, second.Sku, "Chân đế máy quét", null, false),
                new ProductAccessoryDto(first.Id, first.Sku, "Cuộn giấy in nhiệt", "/images/paper-roll.webp", true),
            ],
            saved);

        var loadedMain = await GetProductAsync(main.Id);
        Assert.Equal(saved, loadedMain.Accessories);

        // One direction only: choosing B for A does not choose A for B.
        var loadedFirst = await GetProductAsync(first.Id);
        Assert.Empty(loadedFirst.Accessories);

        var reordered = await SetAccessoriesAsync(main.Id, first.Id, second.Id);
        Assert.Equal([first.Id, second.Id], reordered.Select(item => item.Id));
        Assert.Equal([first.Id, second.Id], (await GetProductAsync(main.Id)).Accessories.Select(item => item.Id));

        var cleared = await SetAccessoriesAsync(main.Id);
        Assert.Empty(cleared);
        Assert.Empty((await GetProductAsync(main.Id)).Accessories);
    }

    [Fact]
    public async Task InvalidAccessoryListsAreRejectedWithAccessoryIdsErrorAsync()
    {
        var main = await CreateProductAsync();
        var other = await CreateProductAsync();

        // Self reference.
        await AssertInvalidAsync(main.Id, [main.Id]);

        // Duplicate.
        await AssertInvalidAsync(main.Id, [other.Id, other.Id]);

        // Unknown product.
        await AssertInvalidAsync(main.Id, [other.Id, 999_999]);

        // Over limit (21).
        List<int> twentyOne = [];
        for (var i = 0; i < ProductAccessoryService.MaxAccessories + 1; i++)
        {
            twentyOne.Add((await CreateProductAsync()).Id);
        }

        await AssertInvalidAsync(main.Id, [.. twentyOne]);

        // Exactly 20 is accepted.
        var twenty = await SetAccessoriesAsync(main.Id, [.. twentyOne.Take(ProductAccessoryService.MaxAccessories)]);
        Assert.Equal(ProductAccessoryService.MaxAccessories, twenty.Count);
    }

    [Fact]
    public async Task UnknownProductReturnsNotFoundAsync()
    {
        using var response = await _client.PutAsJsonAsync(
            AccessoriesPath(999_999), new SetAccessoriesRequest([]));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task ChangingAccessoriesKeepsProductVersionAndUpdatingFormKeepsAccessoriesAsync()
    {
        var opened = await CreateProductAsync();
        var accessory = await CreateProductAsync();

        await SetAccessoriesAsync(opened.Id, accessory.Id);

        var afterAccessories = await GetProductAsync(opened.Id);
        Assert.Equal(opened.Version, afterAccessories.Version);

        var updateRequest = new SaveProductRequest(
            opened.Sku,
            opened.CategoryId,
            opened.BrandId,
            opened.Stock + 1,
            opened.WarrantyMonths,
            opened.IsQuoteOnly,
            opened.IsActive,
            opened.PriceVnd,
            opened.PriceUsd,
            new(opened.Specs),
            opened.Vi,
            opened.En,
            opened.Version,
            opened.VideoUrl);
        using var updatedResponse = await _client.PutAsJsonAsync(
            new Uri($"/api/admin/products/{opened.Id}", UriKind.Relative), updateRequest);
        updatedResponse.EnsureSuccessStatusCode();
        var updated = (await updatedResponse.Content.ReadFromJsonAsync<ProductDto>())!;

        Assert.Equal([accessory.Id], updated.Accessories.Select(item => item.Id));
        Assert.Equal([accessory.Id], (await GetProductAsync(opened.Id)).Accessories.Select(item => item.Id));
    }

    [Fact]
    public async Task ConcurrentAccessorySavesThrowOutdatedVersionAsync()
    {
        var main = await CreateProductAsync();
        var accessory = await CreateProductAsync();

        await using var firstScope = api.Services.CreateAsyncScope();
        await using var secondScope = api.Services.CreateAsyncScope();
        var firstRepo = firstScope.ServiceProvider.GetRequiredService<IProductRepository>();
        var secondRepo = secondScope.ServiceProvider.GetRequiredService<IProductRepository>();

        var firstProduct = (await firstRepo.FindWithAccessoriesAsync(main.Id, CancellationToken.None))!;
        var secondProduct = (await secondRepo.FindWithAccessoriesAsync(main.Id, CancellationToken.None))!;

        firstProduct.Accessories.Add(new ProductAccessory
        {
            ProductId = main.Id,
            AccessoryId = accessory.Id,
            SortOrder = 1,
        });
        await firstRepo.SaveAccessoryChangesAsync(CancellationToken.None);

        secondProduct.Accessories.Add(new ProductAccessory
        {
            ProductId = main.Id,
            AccessoryId = accessory.Id,
            SortOrder = 1,
        });
        await Assert.ThrowsAsync<OutdatedVersionException>(
            () => secondRepo.SaveAccessoryChangesAsync(CancellationToken.None));
    }

    [Theory]
    [InlineData(null, HttpStatusCode.Unauthorized)]
    [InlineData(RoleNames.Sales, HttpStatusCode.Forbidden)]
    [InlineData(RoleNames.Warehouse, HttpStatusCode.Forbidden)]
    public async Task OnlyAdministratorsManageAccessoriesAsync(string? role, HttpStatusCode expected)
    {
        var main = await CreateProductAsync();
        using var client = role is null ? api.CreateHttpsClient() : await api.CreateSignedInClientAsync(role);

        using var response = await client.PutAsJsonAsync(
            AccessoriesPath(main.Id), new SetAccessoriesRequest([]));

        Assert.Equal(expected, response.StatusCode);
    }

    private static Uri AccessoriesPath(int id) => new($"/api/admin/products/{id}/accessories", UriKind.Relative);

    private async Task<List<ProductAccessoryDto>> SetAccessoriesAsync(int productId, params int[] accessoryIds)
    {
        using var response = await _client.PutAsJsonAsync(
            AccessoriesPath(productId), new SetAccessoriesRequest(accessoryIds));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<List<ProductAccessoryDto>>())!;
    }

    private async Task AssertInvalidAsync(int productId, int[] accessoryIds)
    {
        using var response = await _client.PutAsJsonAsync(
            AccessoriesPath(productId), new SetAccessoriesRequest(accessoryIds));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(
            ["accessoryIds"],
            problem.GetProperty("errors").EnumerateObject().Select(item => item.Name).ToArray());
    }

    private async Task<ProductDto> GetProductAsync(int id) =>
        (await _client.GetFromJsonAsync<ProductDto>(new Uri($"/api/admin/products/{id}", UriKind.Relative)))!;

    private async Task<ProductDto> CreateProductAsync(string? viName = null, bool isActive = true)
    {
        var number = Interlocked.Increment(ref _lastNumber);
        var request = new SaveProductRequest(
            $"ACC-{number:D4}",
            _categoryId,
            _brandId,
            10,
            12,
            false,
            isActive,
            500_000m,
            20m,
            [],
            new(viName ?? $"Phụ kiện {number}", $"phu-kien-{number}", string.Empty),
            new($"Accessory {number}", $"accessory-{number}", string.Empty));
        using var response = await _client.PostAsJsonAsync(_productsPath, request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task AddImageAsync(int productId, string url)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = await context.Products.SingleAsync(item => item.Id == productId);
        product.Images.Add(new ProductImage { Url = url, SortOrder = 1 });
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
