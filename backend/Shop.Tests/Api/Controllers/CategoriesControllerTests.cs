using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Infrastructure;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class CategoriesControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _publicPath = new("/api/categories", UriKind.Relative);

    private static readonly Uri _adminPath = new("/api/admin/categories", UriKind.Relative);

    private HttpClient _customer = null!;

    private HttpClient _administrator = null!;

    public async Task InitializeAsync()
    {
        await api.Services.SeedSampleDataAsync();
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
    public async Task PublicListReturnsVisibleCategoriesInDisplayOrderWithBothLanguagesAsync()
    {
        var key = Guid.NewGuid().ToString("N")[..8];
        var second = await CreateCategoryAsync(200, true, $"Sau {key}", $"sau-{key}", $"Later {key}", $"later-{key}");
        var first = await CreateCategoryAsync(100, true, $"Trước {key}", $"truoc-{key}", $"Earlier {key}", $"earlier-{key}");
        var hidden = await CreateCategoryAsync(50, false, $"Ẩn {key}", $"an-{key}", $"Hidden {key}", $"hidden-{key}");

        var categories = (await _customer.GetFromJsonAsync<List<CatalogCategoryDto>>(_publicPath))!;
        var ids = categories.ConvertAll(item => item.Id);

        Assert.Contains(new CatalogCategoryDto(first.Id, first.Vi, first.En), categories);
        Assert.Contains(new CatalogCategoryDto(second.Id, second.Vi, second.En), categories);
        Assert.True(ids.IndexOf(first.Id) < ids.IndexOf(second.Id));
        Assert.DoesNotContain(hidden.Id, ids);
    }

    [Fact]
    public async Task MenuMatchesCatalogQueriesForEveryCategoryInDisplayOrderAsync()
    {
        var key = Guid.NewGuid().ToString("N")[..8];
        await CreateCategoryAsync(100, true, $"Trống {key}", $"trong-{key}", $"Empty {key}", $"empty-{key}");

        var categories = (await _customer.GetFromJsonAsync<List<CatalogCategoryDto>>(_publicPath))!;
        var menu = (await _customer.GetFromJsonAsync<JsonElement[]>(
            new Uri("/api/categories/menu?language=en&currency=usd", UriKind.Relative)))!;

        Assert.Equal(
            categories.Select(category => category.Id),
            menu.Select(entry => entry.GetProperty("categoryId").GetInt32()));
        foreach (var entry in menu)
        {
            var id = entry.GetProperty("categoryId").GetInt32();
            var products = $"/api/products?categoryId={id}&language=en&currency=usd";
            var filters = await _customer.GetFromJsonAsync<JsonElement>(
                new Uri($"/api/products/filters?categoryId={id}", UriKind.Relative));
            var newest = await _customer.GetFromJsonAsync<JsonElement>(
                new Uri($"{products}&sort=newest&pageSize=10", UriKind.Relative));
            var byPrice = await _customer.GetFromJsonAsync<JsonElement>(
                new Uri($"{products}&sort=priceAsc&pageSize=1", UriKind.Relative));
            var cheapest = byPrice.GetProperty("items");

            Assert.Equal(filters.GetRawText(), entry.GetProperty("filters").GetRawText());
            Assert.Equal(newest.GetProperty("items").GetRawText(), entry.GetProperty("newestProducts").GetRawText());
            Assert.Equal(newest.GetProperty("totalCount").GetInt32(), entry.GetProperty("productCount").GetInt32());
            Assert.Equal(
                cheapest.GetArrayLength() == 0 ? "null" : cheapest[0].GetRawText(),
                entry.GetProperty("cheapestProduct").GetRawText());
        }
    }

    [Theory]
    [InlineData("count=0")]
    [InlineData("count=13")]
    [InlineData("language=fr")]
    public async Task InvalidMenuQueriesAreRejectedAsync(string query)
    {
        using var response = await _customer.GetAsync(new Uri($"/api/categories/menu?{query}", UriKind.Relative));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task HiddenCategoryIsMissingFromCategoriesListWhileItsProductsStillAppearAsync()
    {
        var key = Guid.NewGuid().ToString("N")[..8];
        var hiddenCategory = await CreateCategoryAsync(
            1, false, $"Danh mục ẩn {key}", $"danh-muc-an-{key}", $"Hidden category {key}", $"hidden-category-{key}");
        var brandId = await CreateBrandAsync(key);
        var sku = $"HCAT-{key}";

        var productRequest = new SaveProductRequest(
            sku,
            hiddenCategory.Id,
            brandId,
            5,
            12,
            false,
            true,
            1_000_000m,
            40m,
            [],
            new($"Sản phẩm ẩn danh mục {key}", $"san-pham-an-danh-muc-{key}", string.Empty),
            new($"Hidden category product {key}", $"hidden-category-product-{key}", string.Empty));
        using var created = await _administrator.PostAsJsonAsync("/api/admin/products", productRequest);
        created.EnsureSuccessStatusCode();
        var product = (await created.Content.ReadFromJsonAsync<ProductDto>())!;

        var categories = (await _customer.GetFromJsonAsync<List<CatalogCategoryDto>>(_publicPath))!;
        Assert.DoesNotContain(categories, item => item.Id == hiddenCategory.Id);

        var products = (await _customer.GetFromJsonAsync<PagedResult<ProductCardDto>>(
            new Uri($"/api/products?language=vi&categoryId={hiddenCategory.Id}&pageSize=100", UriKind.Relative)))!;
        Assert.Contains(products.Items, item => item.Id == product.Id);
    }

    private async Task<CategoryDto> CreateCategoryAsync(
        int sortOrder, bool isActive, string viName, string viSlug, string enName, string enSlug)
    {
        var request = new SaveCategoryRequest(sortOrder, isActive, new(viName, viSlug), new(enName, enSlug));
        using var response = await _administrator.PostAsJsonAsync(_adminPath, request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CategoryDto>())!;
    }

    private async Task<int> CreateBrandAsync(string key)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var brand = new Brand { Name = $"Brand {key}", Slug = $"brand-{key}" };
        context.Brands.Add(brand);
        await context.SaveChangesAsync();
        return brand.Id;
    }
}
