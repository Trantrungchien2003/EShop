using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Categories;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Infrastructure;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class SitemapControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _sitemapPath = new("/api/sitemap", UriKind.Relative);

    private static readonly Uri _adminCategoriesPath = new("/api/admin/categories", UriKind.Relative);

    private static readonly Uri _adminProductsPath = new("/api/admin/products", UriKind.Relative);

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
    public async Task SitemapReturnsVisibleCategoriesAndProductsInBothLanguagesAndOmitsHiddenAsync()
    {
        var key = Guid.NewGuid().ToString("N")[..8];
        var brandId = await CreateBrandAsync(key);

        var visibleCategory = await CreateCategoryAsync(
            10, true, $"Danh mục hiện {key}", $"danh-muc-hien-{key}", $"Visible category {key}", $"visible-category-{key}");
        var hiddenCategory = await CreateCategoryAsync(
            20, false, $"Danh mục ẩn {key}", $"danh-muc-an-{key}", $"Hidden category {key}", $"hidden-category-{key}");

        await CreateProductAsync(
            $"SM-VIS-{key}",
            visibleCategory.Id,
            brandId,
            isActive: true,
            viName: $"Sản phẩm hiện {key}",
            viSlug: $"san-pham-hien-{key}",
            enName: $"Visible product {key}",
            enSlug: $"visible-product-{key}");

        await CreateProductAsync(
            $"SM-HID-{key}",
            visibleCategory.Id,
            brandId,
            isActive: false,
            viName: $"Sản phẩm ẩn {key}",
            viSlug: $"san-pham-an-{key}",
            enName: $"Hidden product {key}",
            enSlug: $"hidden-product-{key}");

        await CreateProductAsync(
            $"SM-HCAT-{key}",
            hiddenCategory.Id,
            brandId,
            isActive: true,
            viName: $"Sản phẩm danh mục ẩn {key}",
            viSlug: $"san-pham-danh-muc-an-{key}",
            enName: $"Hidden category product {key}",
            enSlug: $"hidden-category-product-{key}");

        var sitemap = (await _customer.GetFromJsonAsync<SitemapDto>(_sitemapPath))!;

        Assert.Contains(new SitemapSlugDto($"danh-muc-hien-{key}", $"visible-category-{key}"), sitemap.Categories);
        Assert.DoesNotContain(sitemap.Categories, item => item.Vi == $"danh-muc-an-{key}" || item.En == $"hidden-category-{key}");

        Assert.Contains(new SitemapSlugDto($"san-pham-hien-{key}", $"visible-product-{key}"), sitemap.Products);
        Assert.Contains(
            new SitemapSlugDto($"san-pham-danh-muc-an-{key}", $"hidden-category-product-{key}"),
            sitemap.Products);
        Assert.DoesNotContain(sitemap.Products, item => item.Vi == $"san-pham-an-{key}" || item.En == $"hidden-product-{key}");
    }

    private async Task<CategoryDto> CreateCategoryAsync(
        int sortOrder, bool isActive, string viName, string viSlug, string enName, string enSlug)
    {
        var request = new SaveCategoryRequest(sortOrder, isActive, new(viName, viSlug), new(enName, enSlug));
        using var response = await _administrator.PostAsJsonAsync(_adminCategoriesPath, request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CategoryDto>())!;
    }

    private async Task CreateProductAsync(
        string sku,
        int categoryId,
        int brandId,
        bool isActive,
        string viName,
        string viSlug,
        string enName,
        string enSlug)
    {
        var request = new SaveProductRequest(
            sku,
            categoryId,
            brandId,
            5,
            12,
            false,
            isActive,
            1_000_000m,
            40m,
            [],
            new(viName, viSlug, string.Empty),
            new(enName, enSlug, string.Empty));
        using var response = await _administrator.PostAsJsonAsync(_adminProductsPath, request);
        response.EnsureSuccessStatusCode();
    }

    private async Task<int> CreateBrandAsync(string key)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var brand = new Brand { Name = $"SitemapBrand {key}", Slug = $"sitemap-brand-{key}" };
        context.Brands.Add(brand);
        await context.SaveChangesAsync();
        return brand.Id;
    }
}
