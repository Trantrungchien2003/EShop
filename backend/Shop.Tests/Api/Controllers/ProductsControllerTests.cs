using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class ProductsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static int _lastNumber;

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
    public async Task ANewProductAppearsAtOnceAndAHiddenOneDisappearsAsync()
    {
        var sample = await ReadSampleAsync();
        var request = new SaveProductRequest(
            "NEW-1", sample.CategoryId, sample.BrandId, 5, 12, false, true, 1_500_000, 60.5m, [],
            new("Máy mới", "may-moi", string.Empty), new("New machine", "new-machine", string.Empty));

        using var created = await _administrator.PostAsJsonAsync("/api/admin/products", request);
        created.EnsureSuccessStatusCode();
        var product = (await created.Content.ReadFromJsonAsync<ProductDto>())!;

        Assert.Equal(
            new ProductCardDto(product.Id, "NEW-1", "Máy mới", "may-moi", null, 1_500_000, 60.5m, false, null),
            (await ListAsync("vi")).Items[0]);
        Assert.Equal(("New machine", "new-machine"), NameAndSlug((await ListAsync("en")).Items[0]));

        using var hidden = await _administrator.PutAsJsonAsync(
            $"/api/admin/products/{product.Id}", request with { IsActive = false, Version = product.Version });
        hidden.EnsureSuccessStatusCode();

        Assert.DoesNotContain((await ListAsync("vi")).Items, item => item.Id == product.Id);

        static (string Name, string Slug) NameAndSlug(ProductCardDto card) => (card.Name, card.Slug);
    }

    [Fact]
    public async Task QuoteOnlyProductsShowNoPriceAsync()
    {
        var items = (await ListAsync("vi")).Items;

        Assert.Contains(items, item => item.IsQuoteOnly);
        Assert.All(items, item => Assert.Equal(item.IsQuoteOnly, item.PriceVnd is null && item.PriceUsd is null));
    }

    [Fact]
    public async Task SearchMatchesAccentsCaseWordStartSkuBrandCategoryWildcardsAndAnyOrderAsync()
    {
        var ascii = await QueryAsync("language=vi&pageSize=100&search=" + Uri.EscapeDataString("may in"));
        var accented = await QueryAsync("language=vi&pageSize=100&search=" + Uri.EscapeDataString("máy in"));
        var upper = await QueryAsync("language=vi&pageSize=100&search=" + Uri.EscapeDataString("MÁY IN"));

        Assert.NotEmpty(ascii.Items);
        Assert.Equal(ascii.Items.Select(item => item.Id), accented.Items.Select(item => item.Id));
        Assert.Equal(ascii.Items.Select(item => item.Id), upper.Items.Select(item => item.Id));

        var categories = (await _customer.GetFromJsonAsync<List<CatalogCategoryDto>>(
            new Uri("/api/categories", UriKind.Relative)))!;
        var printerCategory = Assert.Single(categories, item => item.Vi.Slug == "may-in-nhiet");
        var printerCategoryIds = (await QueryAsync($"language=vi&pageSize=100&categoryId={printerCategory.Id}"))
            .Items.Select(item => item.Id).ToHashSet();
        Assert.All(
            ascii.Items,
            item => Assert.True(
                item.Name.Contains("máy in", StringComparison.OrdinalIgnoreCase) || printerCategoryIds.Contains(item.Id)));

        var number = NextNumber();
        var brandKey = $"bk{number}";
        var categoryKey = $"ck{number}";
        var brandId = await AddBrandAsync($"Hãng Đặc Biệt {brandKey}");
        var categoryId = await AddCategoryAsync($"Nhóm Riêng {categoryKey}", $"Custom Group {categoryKey}");

        var insideWord = await CreateProductAsync(
            categoryId, brandId, sku: $"ZZ-{number}", viName: $"AlphaXyz{number}Beta", enName: $"AlphaXyz{number}Beta");
        var wordStart = await CreateProductAsync(
            categoryId, brandId, sku: $"YY{number}", viName: $"Thiết bị Xyz{number}Beta thử", enName: $"Device Xyz{number}Beta test");
        var withPercent = await CreateProductAsync(
            categoryId, brandId, viName: $"Spec%100 {categoryKey}", enName: $"Spec%100 {categoryKey}");
        var withUnderscore = await CreateProductAsync(
            categoryId, brandId, viName: $"Spec_100 {categoryKey}", enName: $"Spec_100 {categoryKey}");
        _ = await CreateProductAsync(
            categoryId, brandId, viName: $"SpecX100 {categoryKey}", enName: $"SpecX100 {categoryKey}");

        var wordStartResult = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"xyz{number}")}");
        Assert.Equal([wordStart.Id], wordStartResult.Items.Select(item => item.Id));

        var skuWithDash = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"ZZ-{number}")}");
        var skuWithoutDash = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"zz{number}")}");
        var skuAddedDash = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"yy-{number}")}");
        Assert.Equal([insideWord.Id], skuWithDash.Items.Select(item => item.Id));
        Assert.Equal([insideWord.Id], skuWithoutDash.Items.Select(item => item.Id));
        Assert.Equal([wordStart.Id], skuAddedDash.Items.Select(item => item.Id));

        var byBrand = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"dac {brandKey}")}");
        Assert.Equal(5, byBrand.TotalCount);

        var byCategoryVi = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"nhom {categoryKey}")}");
        var byCategoryEn = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"custom {categoryKey}")}");
        Assert.Equal(5, byCategoryVi.TotalCount);
        Assert.Equal(5, byCategoryEn.TotalCount);

        var percentResult = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"spec%100 {categoryKey}")}");
        var underscoreResult = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"spec_100 {categoryKey}")}");
        Assert.Equal([withPercent.Id], percentResult.Items.Select(item => item.Id));
        Assert.Equal([withUnderscore.Id], underscoreResult.Items.Select(item => item.Id));

        var anyOrder = await QueryAsync($"language=vi&search={Uri.EscapeDataString($"thu xyz{number} thiet")}");
        Assert.Equal([wordStart.Id], anyOrder.Items.Select(item => item.Id));

        var all = await QueryAsync("language=vi&pageSize=1");
        var spacesOnly = await QueryAsync("language=vi&pageSize=1&search=" + Uri.EscapeDataString("   "));
        Assert.Equal(all.TotalCount, spacesOnly.TotalCount);
    }

    [Fact]
    public async Task FiltersBySpecsBrandAndCategoryAsync()
    {
        var key = $"spec{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Spec {key}", $"Spec {key}");
        var brandA = await AddBrandAsync($"BrandA {key}");
        var brandB = await AddBrandAsync($"BrandB {key}");

        var first = await CreateProductAsync(
            categoryId,
            brandA,
            specs: new()
            {
                ["connectivity"] = ["USB", "LAN"],
                ["paperWidth"] = ["80mm"],
                ["barcodeTypes"] = ["1D", "2D"],
            });
        var second = await CreateProductAsync(
            categoryId,
            brandB,
            specs: new()
            {
                ["connectivity"] = ["Bluetooth"],
                ["paperWidth"] = ["58mm"],
                ["barcodeTypes"] = ["1D"],
            });
        var third = await CreateProductAsync(
            categoryId,
            brandA,
            specs: new()
            {
                ["connectivity"] = ["LAN"],
                ["paperWidth"] = ["58mm"],
            });

        var byConnectivity = await QueryAsync($"language=vi&categoryId={categoryId}&connectivity=USB");
        var byPaperWidth = await QueryAsync($"language=vi&categoryId={categoryId}&paperWidth=80mm");
        var byBarcodeType = await QueryAsync($"language=vi&categoryId={categoryId}&barcodeType=2D");
        Assert.Equal([first.Id], byConnectivity.Items.Select(item => item.Id));
        Assert.Equal([first.Id], byPaperWidth.Items.Select(item => item.Id));
        Assert.Equal([first.Id], byBarcodeType.Items.Select(item => item.Id));

        var twoValues = await QueryAsync(
            $"language=vi&categoryId={categoryId}&connectivity=USB&connectivity=Bluetooth");
        Assert.Equal([second.Id, first.Id], twoValues.Items.Select(item => item.Id));

        var twoFilters = await QueryAsync(
            $"language=vi&categoryId={categoryId}&connectivity=LAN&paperWidth=58mm");
        Assert.Equal([third.Id], twoFilters.Items.Select(item => item.Id));

        var byBrand = await QueryAsync($"language=vi&categoryId={categoryId}&brandId={brandB}");
        Assert.Equal([second.Id], byBrand.Items.Select(item => item.Id));

        var byTwoBrands = await QueryAsync($"language=vi&categoryId={categoryId}&brandId={brandA}&brandId={brandB}");
        Assert.Equal(3, byTwoBrands.TotalCount);

        var unknown = await QueryAsync($"language=vi&categoryId={categoryId}&connectivity=RS999");
        Assert.Empty(unknown.Items);
        Assert.Equal(0, unknown.TotalCount);
    }

    [Fact]
    public async Task PriceRangeAndSortingUseRunningSalePriceAndPutQuoteOnlyLastAsync()
    {
        var key = $"price{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Price {key}", $"Price {key}");
        var brandId = await AddBrandAsync($"PriceBrand {key}");
        var now = DateTimeOffset.UtcNow;

        var regular = await CreateProductAsync(categoryId, brandId, priceVnd: 1_000_000m, priceUsd: 40m);
        var runningSale = await CreateProductAsync(categoryId, brandId, priceVnd: 1_200_000m, priceUsd: 50m);
        var upcomingSale = await CreateProductAsync(categoryId, brandId, priceVnd: 1_100_000m, priceUsd: 45m);
        var quoteOnly = await CreateProductAsync(categoryId, brandId, isQuoteOnly: true);

        // 25% off makes runningSale 900,000 VND / 37.50 USD, cheaper than regular.
        await InsertDiscountAsync(runningSale.Id, 25, now.AddHours(-1), now.AddDays(1));
        await InsertDiscountAsync(upcomingSale.Id, 50, now.AddDays(1), now.AddDays(2));

        var vndAsc = await QueryAsync($"language=vi&categoryId={categoryId}&currency=vnd&sort=priceAsc");
        var vndDesc = await QueryAsync($"language=vi&categoryId={categoryId}&currency=vnd&sort=priceDesc");
        var usdAsc = await QueryAsync($"language=vi&categoryId={categoryId}&currency=usd&sort=priceAsc");
        var usdDesc = await QueryAsync($"language=vi&categoryId={categoryId}&currency=usd&sort=priceDesc");

        Assert.Equal([runningSale.Id, regular.Id, upcomingSale.Id, quoteOnly.Id], vndAsc.Items.Select(item => item.Id));
        Assert.Equal([upcomingSale.Id, regular.Id, runningSale.Id, quoteOnly.Id], vndDesc.Items.Select(item => item.Id));
        Assert.Equal([runningSale.Id, regular.Id, upcomingSale.Id, quoteOnly.Id], usdAsc.Items.Select(item => item.Id));
        Assert.Equal([upcomingSale.Id, regular.Id, runningSale.Id, quoteOnly.Id], usdDesc.Items.Select(item => item.Id));

        var vndRange = await QueryAsync(
            $"language=vi&categoryId={categoryId}&currency=vnd&minPrice=850000&maxPrice=950000");
        Assert.Equal([runningSale.Id], vndRange.Items.Select(item => item.Id));

        var usdRange = await QueryAsync(
            $"language=vi&categoryId={categoryId}&currency=usd&minPrice=35&maxPrice=38");
        Assert.Equal([runningSale.Id], usdRange.Items.Select(item => item.Id));

        var wideRange = await QueryAsync(
            $"language=vi&categoryId={categoryId}&currency=vnd&minPrice=0&maxPrice=10000000");
        Assert.DoesNotContain(wideRange.Items, item => item.Id == quoteOnly.Id);
        Assert.Equal(3, wideRange.TotalCount);
    }

    [Fact]
    public async Task OnSaleOnlyListsRunningSalesAsync()
    {
        var key = $"sale{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Sale {key}", $"Sale {key}");
        var brandId = await AddBrandAsync($"SaleBrand {key}");
        var now = DateTimeOffset.UtcNow;

        var running = await CreateProductAsync(categoryId, brandId);
        var upcoming = await CreateProductAsync(categoryId, brandId);
        var ended = await CreateProductAsync(categoryId, brandId);
        _ = await CreateProductAsync(categoryId, brandId);
        _ = await CreateProductAsync(categoryId, brandId, isQuoteOnly: true);

        await InsertDiscountAsync(running.Id, 15, now.AddHours(-1), now.AddDays(1));
        await InsertDiscountAsync(upcoming.Id, 20, now.AddDays(1), now.AddDays(2));
        await InsertDiscountAsync(ended.Id, 10, now.AddDays(-2), now.AddHours(-1));

        var onSale = await QueryAsync($"language=vi&categoryId={categoryId}&onSale=true");

        Assert.Equal([running.Id], onSale.Items.Select(item => item.Id));
    }

    [Theory]
    [InlineData("priceAsc")]
    [InlineData("priceDesc")]
    public async Task PagingOverPriceOrderReturnsEveryProductExactlyOnceAsync(string sort)
    {
        List<int> ids = [];
        var page = 1;
        int totalCount;
        do
        {
            var result = await QueryAsync($"language=vi&sort={sort}&page={page}&pageSize=3");
            totalCount = result.TotalCount;
            ids.AddRange(result.Items.Select(item => item.Id));
            page++;
        }
        while (ids.Count < totalCount);

        Assert.True(totalCount > 3);
        Assert.Equal(totalCount, ids.Count);
        Assert.Equal(totalCount, ids.Distinct().Count());
    }

    [Fact]
    public async Task FiltersEndpointCountsMatchListAndExcludeHiddenProductsAsync()
    {
        var key = $"flt{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Filters {key}", $"Filters {key}");
        var brandZ = await AddBrandAsync($"Zeta {key}");
        var brandA = await AddBrandAsync($"Alpha {key}");
        var hiddenBrand = await AddBrandAsync($"Hidden {key}");

        _ = await CreateProductAsync(
            categoryId,
            brandZ,
            specs: new()
            {
                ["connectivity"] = ["USB", "LAN"],
                ["paperWidth"] = ["80mm"],
                ["barcodeTypes"] = ["1D", "2D"],
            });
        _ = await CreateProductAsync(
            categoryId,
            brandA,
            specs: new()
            {
                ["connectivity"] = ["USB"],
                ["paperWidth"] = ["58mm"],
                ["barcodeTypes"] = ["1D"],
            });
        _ = await CreateProductAsync(
            categoryId,
            brandA,
            specs: new()
            {
                ["connectivity"] = ["Bluetooth"],
                ["paperWidth"] = ["80mm"],
            });
        _ = await CreateProductAsync(
            categoryId,
            hiddenBrand,
            isActive: false,
            specs: new()
            {
                ["connectivity"] = ["HiddenPort"],
                ["paperWidth"] = ["99mm"],
                ["barcodeTypes"] = ["QR"],
            });

        var filters = (await _customer.GetFromJsonAsync<CatalogFiltersDto>(
            new Uri($"/api/products/filters?categoryId={categoryId}", UriKind.Relative)))!;

        Assert.Equal([brandA, brandZ], filters.Brands.Select(option => option.Id));
        Assert.DoesNotContain(filters.Brands, option => option.Id == hiddenBrand);
        Assert.DoesNotContain(filters.Connectivity, option => option.Value == "HiddenPort");
        Assert.Equal(["USB", "Bluetooth", "LAN"], filters.Connectivity.Select(option => option.Value));
        Assert.Equal(["80mm", "58mm"], filters.PaperWidth.Select(option => option.Value));
        Assert.Equal(["1D", "2D"], filters.BarcodeType.Select(option => option.Value));

        foreach (var brand in filters.Brands)
        {
            var list = await QueryAsync($"language=vi&categoryId={categoryId}&brandId={brand.Id}");
            Assert.Equal(brand.Count, list.TotalCount);
        }

        foreach (var option in filters.Connectivity)
        {
            var list = await QueryAsync(
                $"language=vi&categoryId={categoryId}&connectivity={Uri.EscapeDataString(option.Value)}");
            Assert.Equal(option.Count, list.TotalCount);
        }

        foreach (var option in filters.PaperWidth)
        {
            var list = await QueryAsync(
                $"language=vi&categoryId={categoryId}&paperWidth={Uri.EscapeDataString(option.Value)}");
            Assert.Equal(option.Count, list.TotalCount);
        }

        foreach (var option in filters.BarcodeType)
        {
            var list = await QueryAsync(
                $"language=vi&categoryId={categoryId}&barcodeType={Uri.EscapeDataString(option.Value)}");
            Assert.Equal(option.Count, list.TotalCount);
        }
    }

    [Theory]
    [InlineData("")]
    [InlineData("language=fr")]
    [InlineData("language=9")]
    [InlineData("language=vi&page=0")]
    [InlineData("language=vi&pageSize=101")]
    [InlineData("language=vi&sort=x")]
    [InlineData("language=vi&sort=9")]
    [InlineData("language=vi&currency=EUR")]
    [InlineData("language=vi&currency=9")]
    [InlineData("language=vi&minPrice=-1")]
    [InlineData("language=vi&maxPrice=-1")]
    public async Task InvalidQueriesAreRejectedAsync(string query)
    {
        using var response = await _customer.GetAsync(new Uri($"/api/products?{query}", UriKind.Relative));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task TooManyBrandIdsAndTooLongSearchAreRejectedAsync()
    {
        var brandQuery = string.Join('&', Enumerable.Range(1, 21).Select(id => $"brandId={id}"));
        var longSearch = new string('a', 101);

        using var tooManyBrands = await _customer.GetAsync(
            new Uri($"/api/products?language=vi&{brandQuery}", UriKind.Relative));
        using var tooLongSearch = await _customer.GetAsync(
            new Uri($"/api/products?language=vi&search={longSearch}", UriKind.Relative));
        using var tooLongFilterSearch = await _customer.GetAsync(
            new Uri($"/api/products/filters?search={longSearch}", UriKind.Relative));

        Assert.Equal(HttpStatusCode.BadRequest, tooManyBrands.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, tooLongSearch.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, tooLongFilterSearch.StatusCode);
    }

    private static int NextNumber() => Interlocked.Increment(ref _lastNumber);

    private async Task<PagedResult<ProductCardDto>> ListAsync(string language) =>
        await QueryAsync($"language={language}&pageSize=100");

    private async Task<PagedResult<ProductCardDto>> QueryAsync(string query) =>
        (await _customer.GetFromJsonAsync<PagedResult<ProductCardDto>>(
            new Uri($"/api/products?{query}", UriKind.Relative)))!;

    private async Task<ProductDto> ReadSampleAsync()
    {
        var id = (await ListAsync("vi")).Items[0].Id;
        return (await _administrator.GetFromJsonAsync<ProductDto>(
            new Uri($"/api/admin/products/{id}", UriKind.Relative)))!;
    }

    private async Task<ProductDto> CreateProductAsync(
        int categoryId,
        int brandId,
        string? sku = null,
        bool isQuoteOnly = false,
        bool isActive = true,
        decimal priceVnd = 1_290_000m,
        decimal priceUsd = 52m,
        Dictionary<string, string[]>? specs = null,
        string? viName = null,
        string? enName = null)
    {
        var number = NextNumber();
        var request = new SaveProductRequest(
            sku ?? $"CAT-{number:D4}",
            categoryId,
            brandId,
            10,
            12,
            isQuoteOnly,
            isActive,
            isQuoteOnly ? null : priceVnd,
            isQuoteOnly ? null : priceUsd,
            specs ?? [],
            new(viName ?? $"Sản phẩm {number}", $"san-pham-cat-{number}", string.Empty),
            new(enName ?? $"Product {number}", $"product-cat-{number}", string.Empty));
        using var response = await _administrator.PostAsJsonAsync("/api/admin/products", request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<int> AddCategoryAsync(string viName, string enName)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var slug = $"cat-{Guid.NewGuid():N}";
        var category = new Category
        {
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
        var brand = new Brand { Name = name, Slug = $"brand-{Guid.NewGuid():N}" };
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
