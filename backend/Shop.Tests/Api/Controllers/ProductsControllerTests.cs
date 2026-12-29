using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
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
        var ascii = await QueryAsync("language=vi&pageSize=100&search=" + Uri.EscapeDataString("ban phim"));
        var accented = await QueryAsync("language=vi&pageSize=100&search=" + Uri.EscapeDataString("bàn phím"));
        var upper = await QueryAsync("language=vi&pageSize=100&search=" + Uri.EscapeDataString("BÀN PHÍM"));

        Assert.NotEmpty(ascii.Items);
        Assert.Equal(ascii.Items.Select(item => item.Id), accented.Items.Select(item => item.Id));
        Assert.Equal(ascii.Items.Select(item => item.Id), upper.Items.Select(item => item.Id));

        var categories = (await _customer.GetFromJsonAsync<List<CatalogCategoryDto>>(
            new Uri("/api/categories", UriKind.Relative)))!;
        var keyboardCategory = Assert.Single(categories, item => item.Vi.Slug == "ban-phim");
        var keyboardCategoryIds = (await QueryAsync($"language=vi&pageSize=100&categoryId={keyboardCategory.Id}"))
            .Items.Select(item => item.Id).ToHashSet();
        Assert.All(
            ascii.Items,
            item => Assert.True(
                item.Name.Contains("bàn phím", StringComparison.OrdinalIgnoreCase) || keyboardCategoryIds.Contains(item.Id)));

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

    [Theory]
    [InlineData("")]
    [InlineData("id=1&id=2&id=3&id=4&id=5")]
    [InlineData("id=1&id=1")]
    [InlineData("id=0")]
    [InlineData("id=-1")]
    public async Task CompareRequiresOneToFourDistinctPositiveIdsAsync(string query)
    {
        using var response = await _customer.GetAsync(new Uri($"/api/products/compare?{query}", UriKind.Relative));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.NotEmpty(document.RootElement.GetProperty("errors").GetProperty("id").EnumerateArray());
    }

    [Fact]
    public async Task CompareReturnsOnlyVisibleProductsInRequestOrderAsync()
    {
        var key = $"compare{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Nhóm {key}", $"Category {key}");
        var hiddenCategoryId = await AddCategoryAsync($"Ẩn {key}", $"Hidden {key}", isActive: false);
        var brandId = await AddBrandAsync($"Brand {key}");
        var first = await CreateProductAsync(hiddenCategoryId, brandId, isQuoteOnly: true, stock: 0);
        var hidden = await CreateProductAsync(categoryId, brandId, isActive: false);
        var last = await CreateProductAsync(
            categoryId, brandId, warrantyMonths: 24, specs: new() { ["connectivity"] = ["USB", "LAN"] });
        await AddImagesAsync(last.Id, ("/second.webp", 2), ("/first.webp", 1));
        var now = DateTimeOffset.UtcNow;
        await InsertDiscountAsync(last.Id, 20, now.AddHours(-1), now.AddDays(1));

        var path = $"/api/products/compare?language=en&id={last.Id}&id={hidden.Id}&id={int.MaxValue}&id={first.Id}";
        var json = await _customer.GetStringAsync(new Uri(path, UriKind.Relative));
        Assert.DoesNotContain("\"stock\":", json, StringComparison.OrdinalIgnoreCase);
        var items = JsonSerializer.Deserialize<ProductCompareDto[]>(json, JsonSerializerOptions.Web)!;
        Assert.Equal([last.Id, first.Id], items.Select(item => item.Id));
        var sale = items[0];
        Assert.Equal((last.En.Name, last.En.Slug), (sale.Name, sale.Slug));
        Assert.Equal($"Brand {key}", sale.Brand);
        Assert.Equal(categoryId, sale.CategoryId);
        Assert.Equal($"Category {key}", sale.CategoryName);
        Assert.Equal("/first.webp", sale.ImageUrl);
        Assert.Equal(24, sale.WarrantyMonths);
        Assert.Equal(["USB", "LAN"], sale.Specs["connectivity"]);
        Assert.True(sale.InStock);
        var detail = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{last.Vi.Slug}", UriKind.Relative)))!;
        Assert.NotNull(detail.Sale);
        Assert.Equal(detail.Sale, sale.Sale);
        Assert.Equal((detail.PriceVnd, detail.PriceUsd), (sale.PriceVnd, sale.PriceUsd));

        var quote = items[1];
        Assert.Null(quote.CategoryId);
        Assert.Null(quote.CategoryName);
        Assert.False(quote.InStock);
        Assert.True(quote.IsQuoteOnly);
        Assert.Null(quote.PriceVnd);
        Assert.Null(quote.PriceUsd);
        Assert.Null(quote.Sale);

        var vietnamese = (await _customer.GetFromJsonAsync<ProductCompareDto[]>(
            new Uri($"/api/products/compare?id={first.Id}&id={last.Id}", UriKind.Relative)))!;
        Assert.Equal([first.Id, last.Id], vietnamese.Select(item => item.Id));
        Assert.Equal((last.Vi.Name, last.Vi.Slug), (vietnamese[1].Name, vietnamese[1].Slug));
        Assert.Equal($"Nhóm {key}", vietnamese[1].CategoryName);
    }

    [Fact]
    public async Task ProductDetailReturnsVisibleFixedPriceProductWithAllFieldsAndNoStockNumberAsync()
    {
        var key = $"det{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Danh mục {key}", $"Category {key}");
        var brandId = await AddBrandAsync($"Brand {key}");
        var viSlug = $"may-chi-tiet-{key}";
        var enSlug = $"detail-machine-{key}";

        var created = await CreateProductAsync(
            categoryId,
            brandId,
            sku: $"DET-{key}",
            stock: 7,
            warrantyMonths: 24,
            priceVnd: 2_450_000m,
            priceUsd: 98.5m,
            specs: new()
            {
                ["connectivity"] = ["USB", "LAN"],
                ["paperWidth"] = ["80mm"],
            },
            viName: $"Máy chi tiết {key}",
            enName: $"Detail machine {key}",
            viSlug: viSlug,
            enSlug: enSlug,
            viDescription: "Mô tả tiếng Việt.\nDòng hai.",
            enDescription: "English description.\nSecond line.");

        await AddImagesAsync(
            created.Id,
            ("/images/last.webp", 2),
            ("/images/first-a.webp", 0),
            ("/images/middle.webp", 1),
            ("/images/first-b.webp", 0));

        using var viResponse = await _customer.GetAsync(new Uri($"/api/products/{viSlug}", UriKind.Relative));
        viResponse.EnsureSuccessStatusCode();
        var rawJson = await viResponse.Content.ReadAsStringAsync();

        using (var document = JsonDocument.Parse(rawJson))
        {
            Assert.False(document.RootElement.TryGetProperty("stock", out _));
            Assert.DoesNotContain(
                document.RootElement.EnumerateObject(),
                property => string.Equals(property.Name, "stock", StringComparison.OrdinalIgnoreCase));
            Assert.Equal(JsonValueKind.True, document.RootElement.GetProperty("inStock").ValueKind);
        }

        var detail = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{viSlug}", UriKind.Relative)))!;

        Assert.Equal(created.Id, detail.Id);
        Assert.Equal($"DET-{key}", detail.Sku);
        Assert.Equal(new ProductText($"Máy chi tiết {key}", viSlug, "Mô tả tiếng Việt.\nDòng hai."), detail.Vi);
        Assert.Equal(new ProductText($"Detail machine {key}", enSlug, "English description.\nSecond line."), detail.En);
        Assert.Equal($"Brand {key}", detail.Brand);
        Assert.NotNull(detail.Category);
        Assert.Equal(categoryId, detail.Category.Id);
        Assert.Equal($"Danh mục {key}", detail.Category.Vi.Name);
        Assert.Equal($"Category {key}", detail.Category.En.Name);
        Assert.Equal<string>(
            ["/images/first-a.webp", "/images/first-b.webp", "/images/middle.webp", "/images/last.webp"],
            detail.ImageUrls);
        Assert.Equal<string>(["USB", "LAN"], detail.Specs["connectivity"]);
        Assert.Equal<string>(["80mm"], detail.Specs["paperWidth"]);
        Assert.Equal(24, detail.WarrantyMonths);
        Assert.True(detail.InStock);
        Assert.False(detail.IsQuoteOnly);
        Assert.Equal(2_450_000m, detail.PriceVnd);
        Assert.Equal(98.5m, detail.PriceUsd);
        Assert.Null(detail.Sale);

        var byEnglishSlug = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{enSlug}", UriKind.Relative)))!;
        Assert.Equal(created.Id, byEnglishSlug.Id);
    }

    [Fact]
    public async Task ProductDetailPrefersRequestedLanguageWhenSameSlugExistsInBothLanguagesAsync()
    {
        var key = $"same{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Same {key}", $"Same {key}");
        var brandId = await AddBrandAsync($"SameBrand {key}");
        var sharedSlug = $"shared-slug-{key}";

        var viOwner = await CreateProductAsync(
            categoryId, brandId, viSlug: sharedSlug, enSlug: $"en-other-{key}");
        var enOwner = await CreateProductAsync(
            categoryId, brandId, viSlug: $"vi-other-{key}", enSlug: sharedSlug);

        var defaultResult = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{sharedSlug}", UriKind.Relative)))!;
        var viResult = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{sharedSlug}?language=vi", UriKind.Relative)))!;
        var enResult = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{sharedSlug}?language=en", UriKind.Relative)))!;

        Assert.Equal(viOwner.Id, defaultResult.Id);
        Assert.Equal(viOwner.Id, viResult.Id);
        Assert.Equal(enOwner.Id, enResult.Id);

        using var invalidLang = await _customer.GetAsync(
            new Uri($"/api/products/{sharedSlug}?language=fr", UriKind.Relative));
        using var invalidEnumNumber = await _customer.GetAsync(
            new Uri($"/api/products/{sharedSlug}?language=9", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadRequest, invalidLang.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, invalidEnumNumber.StatusCode);
    }

    [Fact]
    public async Task ProductDetailIncludesOnlyRunningSaleAsync()
    {
        var key = $"detsale{NextNumber()}";
        var categoryId = await AddCategoryAsync($"DetailSale {key}", $"DetailSale {key}");
        var brandId = await AddBrandAsync($"DetailSaleBrand {key}");
        var now = DateTimeOffset.UtcNow;

        var running = await CreateProductAsync(
            categoryId, brandId, priceVnd: 1_290_000m, priceUsd: 52m, viSlug: $"sale-run-{key}");
        var upcoming = await CreateProductAsync(
            categoryId, brandId, priceVnd: 1_290_000m, priceUsd: 52m, viSlug: $"sale-up-{key}");
        var ended = await CreateProductAsync(
            categoryId, brandId, priceVnd: 1_290_000m, priceUsd: 52m, viSlug: $"sale-end-{key}");

        var future = now.AddDays(3);
        var runningEnd = new DateTimeOffset(future.Ticks - (future.Ticks % TimeSpan.TicksPerSecond), TimeSpan.Zero);
        await InsertDiscountAsync(running.Id, 20, now.AddHours(-1), runningEnd);
        await InsertDiscountAsync(upcoming.Id, 25, now.AddDays(1), now.AddDays(2));
        await InsertDiscountAsync(ended.Id, 15, now.AddDays(-2), now.AddHours(-1));

        var runningDetail = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/sale-run-{key}", UriKind.Relative)))!;
        var upcomingDetail = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/sale-up-{key}", UriKind.Relative)))!;
        var endedDetail = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/sale-end-{key}", UriKind.Relative)))!;

        Assert.NotNull(runningDetail.Sale);
        Assert.Equal(20, runningDetail.Sale.Percent);
        Assert.Equal(runningEnd, runningDetail.Sale.EndAt);
        Assert.Equal(SalePrice.Calculate(CurrencyCode.Vnd, 1_290_000m, 20), runningDetail.Sale.PriceVnd);
        Assert.Equal(SalePrice.Calculate(CurrencyCode.Usd, 52m, 20), runningDetail.Sale.PriceUsd);
        Assert.Null(upcomingDetail.Sale);
        Assert.Null(endedDetail.Sale);
    }

    [Fact]
    public async Task ProductDetailQuoteOnlyNeverSendsPriceOrSaleAsync()
    {
        var key = $"detq{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Quote {key}", $"Quote {key}");
        var brandId = await AddBrandAsync($"QuoteBrand {key}");
        var slug = $"quote-only-{key}";
        var now = DateTimeOffset.UtcNow;

        var product = await CreateProductAsync(categoryId, brandId, isQuoteOnly: true, viSlug: slug);

        // Even if price or sale rows exist in the database, a quote-only product must not expose them.
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var entity = await context.Products.SingleAsync(item => item.Id == product.Id);
            entity.Prices.Add(new ProductPrice { CurrencyCode = CurrencyCode.Vnd, Price = 5_000_000m });
            entity.Prices.Add(new ProductPrice { CurrencyCode = CurrencyCode.Usd, Price = 200m });
            entity.Discounts.Add(new ProductDiscount
            {
                Percent = 10,
                StartAt = now.AddHours(-1),
                EndAt = now.AddDays(1),
            });
            await context.SaveChangesAsync();
        }

        var detail = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{slug}", UriKind.Relative)))!;

        Assert.True(detail.IsQuoteOnly);
        Assert.Null(detail.PriceVnd);
        Assert.Null(detail.PriceUsd);
        Assert.Null(detail.Sale);
    }

    [Fact]
    public async Task ProductDetailHandlesHiddenUnknownHiddenCategoryOutOfStockAndFiltersRouteAsync()
    {
        var key = $"edge{NextNumber()}";
        var visibleCategoryId = await AddCategoryAsync($"Visible {key}", $"Visible {key}");
        var hiddenCategoryId = await AddCategoryAsync($"HiddenCat {key}", $"HiddenCat {key}", isActive: false);
        var brandId = await AddBrandAsync($"EdgeBrand {key}");

        _ = await CreateProductAsync(
            visibleCategoryId, brandId, isActive: false, viSlug: $"hidden-product-{key}");
        var inHiddenCategory = await CreateProductAsync(
            hiddenCategoryId, brandId, stock: 0, viSlug: $"hidden-cat-product-{key}");

        using var hiddenResponse = await _customer.GetAsync(
            new Uri($"/api/products/hidden-product-{key}", UriKind.Relative));
        Assert.Equal(HttpStatusCode.NotFound, hiddenResponse.StatusCode);
        Assert.Equal("application/problem+json", hiddenResponse.Content.Headers.ContentType?.MediaType);

        using var unknownResponse = await _customer.GetAsync(
            new Uri($"/api/products/does-not-exist-{key}", UriKind.Relative));
        Assert.Equal(HttpStatusCode.NotFound, unknownResponse.StatusCode);
        Assert.Equal("application/problem+json", unknownResponse.Content.Headers.ContentType?.MediaType);

        var detail = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/hidden-cat-product-{key}", UriKind.Relative)))!;
        Assert.Equal(inHiddenCategory.Id, detail.Id);
        Assert.Null(detail.Category);
        Assert.False(detail.InStock);

        using var filtersResponse = await _customer.GetAsync(
            new Uri("/api/products/filters", UriKind.Relative));
        filtersResponse.EnsureSuccessStatusCode();
        var filters = await filtersResponse.Content.ReadFromJsonAsync<CatalogFiltersDto>();
        Assert.NotNull(filters);
    }

    [Fact]
    public async Task ProductDetailReturnsVideoCompatibilityAndDownloadsOrderedByIdAsync()
    {
        var key = $"ext{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Ext {key}", $"Ext {key}");
        var brandId = await AddBrandAsync($"ExtBrand {key}");
        var slug = $"ext-product-{key}";

        var created = await CreateProductAsync(
            categoryId,
            brandId,
            viSlug: slug,
            viCompatibility: "Windows 10\nKiotViet",
            enCompatibility: "Windows 10\nPOS Software",
            videoUrl: "https://youtu.be/dQw4w9WgXcQ");

        await AddDownloadsAsync(
            created.Id,
            ("Driver Windows", "driver-win.zip", 2_500_000, "/api/files/downloads/win.zip"),
            ("Hướng dẫn sử dụng", "manual.pdf", 850_000, "/api/files/downloads/manual.pdf"));

        var detail = (await _customer.GetFromJsonAsync<ProductDetailDto>(
            new Uri($"/api/products/{slug}", UriKind.Relative)))!;

        Assert.Equal("dQw4w9WgXcQ", detail.YouTubeVideoId);
        Assert.Equal("Windows 10\nKiotViet", detail.Vi.Compatibility);
        Assert.Equal("Windows 10\nPOS Software", detail.En.Compatibility);
        Assert.Equal(["Driver Windows", "Hướng dẫn sử dụng"], detail.Downloads.Select(item => item.Title));
        Assert.True(detail.Downloads[0].Id < detail.Downloads[1].Id);
        Assert.Equal(
            ("driver-win.zip", 2_500_000L, "/api/files/downloads/win.zip"),
            (detail.Downloads[0].FileName, detail.Downloads[0].SizeBytes, detail.Downloads[0].Url));
    }

    [Fact]
    public async Task PublicAccessoriesReturnActiveAccessoriesInOrderAndHideMissingOrInactiveProductsAsync()
    {
        var key = $"pacc{NextNumber()}";
        var categoryId = await AddCategoryAsync($"Acc {key}", $"Acc {key}");
        var brandId = await AddBrandAsync($"AccBrand {key}");
        var now = DateTimeOffset.UtcNow;

        var main = await CreateProductAsync(categoryId, brandId);
        var hiddenMain = await CreateProductAsync(categoryId, brandId, isActive: false);
        var activeFirst = await CreateProductAsync(
            categoryId, brandId, viName: $"Giấy in {key}", enName: $"Paper {key}", priceVnd: 200_000m, priceUsd: 8m);
        var hiddenAccessory = await CreateProductAsync(categoryId, brandId, isActive: false);
        var activeSecond = await CreateProductAsync(
            categoryId, brandId, viName: $"Chân đế {key}", enName: $"Stand {key}", isQuoteOnly: true);

        await InsertDiscountAsync(activeFirst.Id, 10, now.AddHours(-1), now.AddDays(1));

        using var setMain = await _administrator.PutAsJsonAsync(
            $"/api/admin/products/{main.Id}/accessories",
            new SetAccessoriesRequest([activeSecond.Id, hiddenAccessory.Id, activeFirst.Id]));
        setMain.EnsureSuccessStatusCode();

        using var setHiddenMain = await _administrator.PutAsJsonAsync(
            $"/api/admin/products/{hiddenMain.Id}/accessories",
            new SetAccessoriesRequest([activeFirst.Id]));
        setHiddenMain.EnsureSuccessStatusCode();

        var viList = (await _customer.GetFromJsonAsync<List<ProductCardDto>>(
            new Uri($"/api/products/{main.Id}/accessories?language=vi", UriKind.Relative)))!;
        Assert.Equal([activeSecond.Id, activeFirst.Id], viList.Select(item => item.Id));
        Assert.Equal([$"Chân đế {key}", $"Giấy in {key}"], viList.Select(item => item.Name));
        Assert.True(viList[0].IsQuoteOnly);
        Assert.Null(viList[0].PriceVnd);
        Assert.NotNull(viList[1].Sale);
        Assert.Equal(10, viList[1].Sale!.Percent);

        var enList = (await _customer.GetFromJsonAsync<List<ProductCardDto>>(
            new Uri($"/api/products/{main.Id}/accessories?language=en", UriKind.Relative)))!;
        Assert.Equal([$"Stand {key}", $"Paper {key}"], enList.Select(item => item.Name));

        var emptyList = (await _customer.GetFromJsonAsync<List<ProductCardDto>>(
            new Uri($"/api/products/{activeFirst.Id}/accessories?language=vi", UriKind.Relative)))!;
        Assert.Empty(emptyList);

        using var hiddenResponse = await _customer.GetAsync(
            new Uri($"/api/products/{hiddenMain.Id}/accessories?language=vi", UriKind.Relative));
        using var missingResponse = await _customer.GetAsync(
            new Uri("/api/products/999999/accessories?language=vi", UriKind.Relative));
        using var invalidLanguage = await _customer.GetAsync(
            new Uri($"/api/products/{main.Id}/accessories?language=fr", UriKind.Relative));

        Assert.Equal(HttpStatusCode.NotFound, hiddenResponse.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, missingResponse.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, invalidLanguage.StatusCode);
    }

    private static int NextNumber() => Interlocked.Increment(ref _lastNumber);

    private async Task<PagedResult<ProductCardDto>> ListAsync(string language) =>
        await QueryAsync($"language={language}&pageSize=100");

    private async Task<PagedResult<ProductCardDto>> QueryAsync(string query) =>
        (await _customer.GetFromJsonAsync<PagedResult<ProductCardDto>>(
            new Uri($"/api/products?{query}", UriKind.Relative)))!;

    [Fact]
    public async Task FiltersAndDetailShowOnlyActiveBrandLogosAsync()
    {
        var categoryId = await AddCategoryAsync("Logo", "Logo");
        var brandId = await AddBrandAsync("Logo");
        var product = await CreateProductAsync(categoryId, brandId);
        var brandPath = new Uri($"/api/admin/brands/{brandId}", UriKind.Relative);
        using var form = new MultipartFormDataContent();
        form.Add(new ByteArrayContent([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]), "file", "logo.jpg");
        using var uploaded = await _administrator.PutAsync(new Uri($"{brandPath}/logo", UriKind.Relative), form);
        uploaded.EnsureSuccessStatusCode();
        var url = (await uploaded.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("logoUrl").GetString();
        Assert.NotNull(url);

        using var blocked = await _administrator.DeleteAsync(brandPath);
        Assert.Equal(HttpStatusCode.Conflict, blocked.StatusCode);
        using var logo = await _customer.GetAsync(new Uri(url, UriKind.Relative));
        Assert.Equal(HttpStatusCode.OK, logo.StatusCode);

        var filtersPath = new Uri("/api/products/filters", UriKind.Relative);
        var detailPath = new Uri($"/api/products/{product.Vi.Slug}", UriKind.Relative);
        var filters = (await _customer.GetFromJsonAsync<CatalogFiltersDto>(filtersPath))!;
        Assert.Equal(url, Assert.Single(filters.Brands, b => b.Id == brandId).LogoUrl);
        Assert.Equal(url, (await _customer.GetFromJsonAsync<ProductDetailDto>(detailPath))!.BrandLogoUrl);

        using var hidden = await _administrator.PutAsJsonAsync(brandPath, new { name = "Logo", slug = "hidden-logo", isActive = false });
        hidden.EnsureSuccessStatusCode();
        filters = (await _customer.GetFromJsonAsync<CatalogFiltersDto>(filtersPath))!;
        Assert.DoesNotContain(filters.Brands, b => b.Id == brandId);
        Assert.Null((await _customer.GetFromJsonAsync<ProductDetailDto>(detailPath))!.BrandLogoUrl);
    }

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
        int stock = 10,
        int warrantyMonths = 12,
        bool isQuoteOnly = false,
        bool isActive = true,
        decimal priceVnd = 1_290_000m,
        decimal priceUsd = 52m,
        Dictionary<string, string[]>? specs = null,
        string? viName = null,
        string? enName = null,
        string? viSlug = null,
        string? enSlug = null,
        string viDescription = "",
        string enDescription = "",
        string viCompatibility = "",
        string enCompatibility = "",
        string? videoUrl = null)
    {
        var number = NextNumber();
        var request = new SaveProductRequest(
            sku ?? $"CAT-{number:D4}",
            categoryId,
            brandId,
            stock,
            warrantyMonths,
            isQuoteOnly,
            isActive,
            isQuoteOnly ? null : priceVnd,
            isQuoteOnly ? null : priceUsd,
            specs ?? [],
            new(viName ?? $"Sản phẩm {number}", viSlug ?? $"san-pham-cat-{number}", viDescription, viCompatibility),
            new(enName ?? $"Product {number}", enSlug ?? $"product-cat-{number}", enDescription, enCompatibility),
            VideoUrl: videoUrl);
        using var response = await _administrator.PostAsJsonAsync("/api/admin/products", request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<int> AddCategoryAsync(string viName, string enName, bool isActive = true)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var slug = $"cat-{Guid.NewGuid():N}";
        var category = new Category
        {
            IsActive = isActive,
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

    private async Task AddImagesAsync(int productId, params (string Url, int SortOrder)[] images)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = await context.Products.SingleAsync(item => item.Id == productId);
        foreach (var (url, sortOrder) in images)
        {
            product.Images.Add(new ProductImage { Url = url, SortOrder = sortOrder });
            await context.SaveChangesAsync();
        }
    }

    private async Task AddDownloadsAsync(
        int productId, params (string Title, string FileName, long SizeBytes, string Url)[] downloads)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = await context.Products.SingleAsync(item => item.Id == productId);
        foreach (var (title, fileName, sizeBytes, url) in downloads)
        {
            product.Downloads.Add(new Download
            {
                Title = title,
                FileName = fileName,
                SizeBytes = sizeBytes,
                Url = url,
            });
            await context.SaveChangesAsync();
        }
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
