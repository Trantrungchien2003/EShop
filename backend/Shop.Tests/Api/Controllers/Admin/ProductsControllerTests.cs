using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Domain.Stock;
using Shop.Infrastructure.Chats;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class ProductsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _path = new("/api/admin/products", UriKind.Relative);

    private static int _lastNumber;

    private HttpClient _client = null!;

    private int _categoryId;

    private int _brandId;

    public async Task InitializeAsync()
    {
        api.Chat.Reset();
        api.ChatProvider.Enabled = true;
        _client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        (_categoryId, _brandId) = await AddCategoryAndBrandAsync();
    }

    public Task DisposeAsync()
    {
        _client.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task ResellerErrorsIdentifySubmittedRowAndFieldAsync()
    {
        var body = JsonSerializer.SerializeToNode(NewRequest(), JsonSerializerOptions.Web)!.AsObject();
        body["resellerPrices"] = JsonNode.Parse("""
            [
              {"currencyCode":"vnd","level":4,"price":1},
              {"currencyCode":"vnd","level":1,"price":1.5},
              {"currencyCode":"vnd","level":1,"price":0},
              {"currencyCode":"usd","level":1,"price":52.5},
              {"currencyCode":"usd","level":2,"price":1.123}
            ]
            """);
        using var response = await _client.PostAsJsonAsync(_path, body);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        foreach (var field in new[] { "[0].level", "[1].price", "[2].level", "[2].price", "[3].price", "[4].price" })
        {
            Assert.True(errors.TryGetProperty($"resellerPrices{field}", out _));
        }
    }

    [Fact]
    public async Task TierErrorsIdentifySubmittedRowAndFieldAsync()
    {
        var body = JsonSerializer.SerializeToNode(NewRequest(), JsonSerializerOptions.Web)!.AsObject();
        body["priceTiers"] = JsonNode.Parse("""
            [
              {"currencyCode":"vnd","minQuantity":1,"price":100},
              {"currencyCode":"vnd","minQuantity":3,"price":100},
              {"currencyCode":"vnd","minQuantity":3,"price":90},
              {"currencyCode":"vnd","minQuantity":4,"price":110},
              {"currencyCode":"usd","minQuantity":3,"price":52.5},
              {"currencyCode":"usd","minQuantity":4,"price":12.123},
              {"currencyCode":"vnd","minQuantity":5,"price":80.5},
              {"currencyCode":"vnd","minQuantity":6,"price":70},
              {"currencyCode":"vnd","minQuantity":7,"price":60},
              {"currencyCode":"vnd","minQuantity":8,"price":50},
              {"currencyCode":"usd","minQuantity":10000,"price":1},
              {"currencyCode":"usd","minQuantity":9,"price":0}
            ]
            """);
        using var response = await _client.PostAsJsonAsync(_path, body);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        foreach (var index in new[] { 0, 2, 9, 10 })
        {
            Assert.True(errors.TryGetProperty($"priceTiers[{index}].minQuantity", out _));
        }
        foreach (var index in new[] { 3, 4, 5, 6, 11 })
        {
            Assert.True(errors.TryGetProperty($"priceTiers[{index}].price", out _));
        }
    }

    [Fact]
    public async Task CreatedProductKeepsEveryFieldAsync()
    {
        var request = NewRequest() with
        {
            Specs = new() { ["connectivity"] = [" USB ", "LAN", "usb"], ["paperWidth"] = ["80mm"] },
        };

        using var response = await _client.PostAsJsonAsync(_path, request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var product = await _client.GetFromJsonAsync<ProductDto>(response.Headers.Location);
        Assert.NotNull(product);
        Assert.Equal($"/api/admin/products/{product.Id}", response.Headers.Location?.ToString());
        Assert.Equal(request.Sku, product.Sku);
        Assert.Equal((_categoryId, _brandId), (product.CategoryId, product.BrandId));
        Assert.Equal((12, 24), (product.Stock, product.WarrantyMonths));
        Assert.Equal((false, true), (product.IsQuoteOnly, product.IsActive));
        Assert.Equal((request.Vi, request.En), (product.Vi, product.En));
        Assert.Equal(["USB", "LAN"], product.Specs["connectivity"]);
        Assert.Equal(["80mm"], product.Specs["paperWidth"]);
        Assert.NotEmpty(product.Version);
    }

    [Fact]
    public async Task VideoUrlAndCompatibilityRoundTripAndCanBeRemovedAsync()
    {
        var baseRequest = NewRequest();
        var request = baseRequest with
        {
            VideoUrl = " https://youtu.be/dQw4w9WgXcQ?t=15 ",
            Vi = baseRequest.Vi with { Compatibility = "  Windows 10 / 11\nKiotViet  " },
            En = baseRequest.En with { Compatibility = "  Windows 10 / 11\nAndroid POS  " },
        };

        var created = await CreateAsync(request);
        Assert.Equal("https://www.youtube.com/watch?v=dQw4w9WgXcQ", created.VideoUrl);
        Assert.Equal("Windows 10 / 11\nKiotViet", created.Vi.Compatibility);
        Assert.Equal("Windows 10 / 11\nAndroid POS", created.En.Compatibility);

        using var badVideo = await _client.PostAsJsonAsync(
            _path, NewRequest() with { VideoUrl = "https://vimeo.com/123456" });
        Assert.Equal(["videoUrl"], await ReadErrorFieldsAsync(badVideo));

        using var tooLongVideo = await _client.PostAsJsonAsync(
            _path, NewRequest() with { VideoUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ&x=" + new string('a', 170) });
        Assert.Equal(["videoUrl"], await ReadErrorFieldsAsync(tooLongVideo));

        var longCompatibilityBase = NewRequest();
        using var tooLongCompatibility = await _client.PostAsJsonAsync(
            _path,
            longCompatibilityBase with
            {
                Vi = longCompatibilityBase.Vi with { Compatibility = new string('a', 5_001) },
            });
        Assert.Equal(["vi.compatibility"], await ReadErrorFieldsAsync(tooLongCompatibility));

        var cleared = await UpdateAsync(created.Id, ToRequest(created) with { VideoUrl = "   " });
        Assert.Null(cleared.VideoUrl);
        Assert.Equal("Windows 10 / 11\nKiotViet", cleared.Vi.Compatibility);
    }

    [Fact]
    public async Task PricesAreStoredAsEnteredAndNeverConvertedAsync()
    {
        var created = await CreateAsync(NewRequest() with { PriceVnd = 1_290_000, PriceUsd = 77.77m });
        Assert.Equal((1_290_000m, 77.77m), (created.PriceVnd, created.PriceUsd));

        var changed = await UpdateAsync(created.Id, ToRequest(created) with { PriceVnd = 990_000 });

        Assert.Equal((990_000m, 77.77m), (changed.PriceVnd, changed.PriceUsd));
    }

    [Theory]
    [InlineData(false, null, "52", "priceVnd")]
    [InlineData(false, "1290000", null, "priceUsd")]
    [InlineData(false, "0", "52", "priceVnd")]
    [InlineData(false, "1290000.5", "52", "priceVnd")]
    [InlineData(false, "1290000", "52.999", "priceUsd")]
    [InlineData(true, "1290000", null, "priceVnd")]
    [InlineData(true, null, "52", "priceUsd")]
    public async Task InvalidPricesAreRejectedAsync(bool isQuoteOnly, string? vnd, string? usd, string field)
    {
        var request = NewRequest() with { IsQuoteOnly = isQuoteOnly, PriceVnd = Parse(vnd), PriceUsd = Parse(usd) };

        using var response = await _client.PostAsJsonAsync(_path, request);

        Assert.Equal([field], await ReadErrorFieldsAsync(response));

        static decimal? Parse(string? price) =>
            price is null ? null : decimal.Parse(price, System.Globalization.CultureInfo.InvariantCulture);
    }

    [Fact]
    public async Task SwitchingToQuoteOnlyRemovesThePricesAsync()
    {
        var created = await CreateAsync(NewRequest());

        var changed = await UpdateAsync(
            created.Id, ToRequest(created) with { IsQuoteOnly = true, PriceVnd = null, PriceUsd = null });

        Assert.True(changed.IsQuoteOnly);
        Assert.Equal((null, null), (changed.PriceVnd, changed.PriceUsd));
        await using var context = CreateContext();
        Assert.False(await context.ProductPrices.AnyAsync(price => price.ProductId == created.Id));
    }

    [Theory]
    [InlineData(-10, -1, true)]
    [InlineData(-1, 1, false)]
    [InlineData(1, 2, false)]
    public async Task AProductWithARunningOrUpcomingSaleCannotBecomeQuoteOnlyAsync(
        int startInDays, int endInDays, bool isAllowed)
    {
        var created = await CreateAsync(NewRequest());
        await using (var context = CreateContext())
        {
            var product = await context.Products.SingleAsync(item => item.Id == created.Id);
            product.Discounts.Add(new ProductDiscount
            {
                Percent = 10,
                StartAt = DateTimeOffset.UtcNow.AddDays(startInDays),
                EndAt = DateTimeOffset.UtcNow.AddDays(endInDays),
            });
            await context.SaveChangesAsync();
        }

        using var response = await _client.PutAsJsonAsync(
            PathOf(created.Id), ToRequest(created) with { IsQuoteOnly = true, PriceVnd = null, PriceUsd = null });

        if (isAllowed)
        {
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }
        else
        {
            Assert.Equal(["isQuoteOnly"], await ReadErrorFieldsAsync(response));
        }
    }

    [Fact]
    public async Task SearchNameIsCreatedWithoutAccentsAsync()
    {
        var request = NewRequest();
        var created = await CreateAsync(request with { Vi = request.Vi with { Name = "  Đầu đọc  THẺ từ " } });
        Assert.Equal("dau doc the tu", await ReadSearchNameAsync());

        await UpdateAsync(created.Id, ToRequest(created) with { Vi = created.Vi with { Name = "Ngăn kéo đựng tiền" } });
        Assert.Equal("ngan keo dung tien", await ReadSearchNameAsync());

        async Task<string> ReadSearchNameAsync()
        {
            await using var context = CreateContext();
            return (await context.ProductTranslations.SingleAsync(
                text => text.ProductId == created.Id && text.Language == Language.Vi)).SearchName;
        }
    }

    [Fact]
    public async Task SkuAndSlugsAreUniqueAsync()
    {
        var first = await CreateAsync(NewRequest());
        var second = await CreateAsync(NewRequest());
        var copy = ToRequest(first);

        using var created = await _client.PostAsJsonAsync(_path, copy);
        using var edited = await _client.PutAsJsonAsync(
            PathOf(second.Id), ToRequest(second) with { Sku = first.Sku.ToLowerInvariant() });

        Assert.Equal(["sku", "vi.slug", "en.slug"], await ReadTakenFieldsAsync(created));
        Assert.Equal(["sku"], await ReadTakenFieldsAsync(edited));
    }

    [Theory]
    [InlineData("vi", "compare")]
    [InlineData("en", "best-sellers")]
    public async Task ReservedSlugsAreRejectedOnCreationAsync(string language, string slug)
    {
        var text = new ProductText("Printer", slug, string.Empty);

        using var response = await PostWithAsync(language, JsonSerializer.SerializeToNode(text, JsonSerializerOptions.Web));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        var error = Assert.Single(problem.GetProperty("errors").EnumerateObject());
        Assert.Equal($"{language}.slug", error.Name);
        Assert.Equal("This address is reserved for the shop. Choose another one.", error.Value[0].GetString());
    }

    [Theory]
    [InlineData("sku", "\"A B\"", "sku")]
    [InlineData("sku", "\"../x\"", "sku")]
    [InlineData("stock", "-1", "stock")]
    [InlineData("warrantyMonths", "121", "warrantyMonths")]
    [InlineData("vi", """{"name":"Máy","slug":"Sai Slug","description":""}""", "vi.slug")]
    [InlineData("en", """{"name":" ","slug":"a-b","description":""}""", "en.name")]
    [InlineData("categoryId", "999999", "categoryId")]
    [InlineData("brandId", "999999", "brandId")]
    [InlineData("specs", """{"colour":["red"]}""", "specs.colour")]
    [InlineData("specs", """{"connectivity":[]}""", "specs.connectivity")]
    [InlineData("specs", """{"connectivity":null}""", "specs.connectivity")]
    [InlineData("specs", """{"connectivity":["USB",null]}""", "specs.connectivity")]
    public async Task InvalidFieldsAreNamedAsync(string property, string json, string field)
    {
        using var response = await PostWithAsync(property, JsonNode.Parse(json));

        Assert.Equal([field], await ReadErrorFieldsAsync(response));
    }

    [Theory]
    [InlineData("categoryId")]
    [InlineData("stock")]
    [InlineData("isActive")]
    [InlineData("isQuoteOnly")]
    [InlineData("specs")]
    [InlineData("en")]
    public async Task MissingFieldsAreRejectedAsync(string property)
    {
        using var response = await PostWithAsync(property, value: null);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task AnOutdatedCopyDoesNotOverwriteNewerChangesAsync()
    {
        var opened = await CreateAsync(NewRequest());

        // Only a text changes here, which is in another table than the version.
        var newer = await UpdateAsync(opened.Id, ToRequest(opened) with { En = opened.En with { Name = "Newer" } });
        using var response = await _client.PutAsJsonAsync(PathOf(opened.Id), ToRequest(opened) with { Stock = 99 });

        Assert.Equal(HttpStatusCode.PreconditionFailed, response.StatusCode);
        var saved = await _client.GetFromJsonAsync<ProductDto>(PathOf(opened.Id));
        Assert.Equal(("Newer", opened.Stock), (saved!.En.Name, saved.Stock));
        Assert.Equal(newer.Version, saved.Version);
    }

    [Fact]
    public async Task FormRecordsOnlyStockDifferencesAndRejectsSerialStockChangesAsync()
    {
        var created = await CreateAsync(NewRequest());
        await using var context = CreateContext();
        await context.Products.Where(item => item.Id == created.Id)
            .ExecuteUpdateAsync(update => update.SetProperty(item => item.LowStockLevel, 5));
        var opened = await _client.GetFromJsonAsync<ProductDto>(PathOf(created.Id));
        var changed = await UpdateAsync(created.Id, ToRequest(opened!) with { Stock = 0 });
        Assert.Equal(5, await context.Products.Where(item => item.Id == created.Id).Select(item => item.LowStockLevel).SingleAsync());
        await context.Products.Where(item => item.Id == created.Id)
            .ExecuteUpdateAsync(update => update.SetProperty(item => item.TracksSerials, true));
        var tracked = await _client.GetFromJsonAsync<ProductDto>(PathOf(created.Id));
        Assert.NotNull(tracked);
        using var refused = await _client.PutAsJsonAsync(PathOf(created.Id), ToRequest(tracked) with { Stock = 1 });
        Assert.Equal(["stock"], await ReadErrorFieldsAsync(refused));
        var renamed = await UpdateAsync(created.Id, ToRequest(tracked) with { WarrantyMonths = 18 });
        Assert.Equal(18, renamed.WarrantyMonths);
        Assert.Equal(changed.Stock, renamed.Stock);

        var admin = ApiFixture.EmailFor(RoleNames.Administrator);
        var userId = await context.Users.Where(user => user.Email == admin).Select(user => user.Id).SingleAsync();
        var movements = await context.StockMovements.Where(item => item.ProductId == created.Id)
            .OrderBy(item => item.Id).ToListAsync();
        Assert.Equal([12, -12], movements.Select(item => item.Quantity));
        Assert.Equal([12, 0], movements.Select(item => item.StockAfter));
        Assert.Equal(renamed.Stock, movements.Sum(item => item.Quantity));
        Assert.All(movements, item =>
        {
            Assert.Equal(StockMovementKind.Correction, item.Kind);
            Assert.Equal(userId, item.UserId);
        });
    }

    [Fact]
    public async Task StockTakenByARemovalIsNotPutBackByAnOpenFormAsync()
    {
        var opened = await CreateAsync(NewRequest());
        using var removal = await _client.PostAsJsonAsync(new Uri("/api/admin/stock/removals", UriKind.Relative),
            new { productId = opened.Id, quantity = 1, reason = "lost" });
        removal.EnsureSuccessStatusCode();

        using var response = await _client.PutAsJsonAsync(PathOf(opened.Id), ToRequest(opened));

        Assert.Equal(HttpStatusCode.PreconditionFailed, response.StatusCode);
    }

    [Fact]
    public async Task EditingNeedsAVersionAsync()
    {
        var created = await CreateAsync(NewRequest());

        using var response = await _client.PutAsJsonAsync(
            PathOf(created.Id), ToRequest(created) with { Version = null });

        Assert.Equal(["version"], await ReadErrorFieldsAsync(response));
    }

    [Fact]
    public async Task ListIsFilteredAndPagedWithTheNewestFirstAsync()
    {
        var first = await CreateAsync(NewRequest());
        var hidden = await CreateAsync(NewRequest() with { IsActive = false });
        var last = await CreateAsync(NewRequest() with { IsQuoteOnly = true, PriceVnd = null, PriceUsd = null });

        var all = await SearchAsync($"categoryId={_categoryId}&brandId={_brandId}");
        var secondPage = await SearchAsync($"categoryId={_categoryId}&page=2&pageSize=2");
        var onlyHidden = await SearchAsync($"categoryId={_categoryId}&isActive=false");
        var otherBrand = await SearchAsync($"categoryId={_categoryId}&brandId=999999");

        Assert.Equal([last.Id, hidden.Id, first.Id], all.Items.Select(item => item.Id));
        Assert.Equal((3, 2, 2), (secondPage.TotalCount, secondPage.Page, secondPage.PageSize));
        Assert.Equal([first.Id], secondPage.Items.Select(item => item.Id));
        Assert.Equal([hidden.Id], onlyHidden.Items.Select(item => item.Id));
        Assert.Equal((0, 0), (otherBrand.TotalCount, otherBrand.Items.Count));
        Assert.Equal((null, null), (all.Items[0].PriceVnd, all.Items[0].PriceUsd));
        Assert.Equal(
            new ProductSummaryDto(first.Id, first.Sku, first.Vi.Name, $"Danh mục {_categoryId}",
                $"Hiệu {_categoryId}", null, 12, 1_290_000, 52.5m, false, true),
            all.Items[2]);
    }

    [Theory]
    [InlineData("máy IN nhiệt", true)]
    [InlineData("nhiet may", true)]
    [InlineData("dung TIEN", true)]
    [InlineData("đựng", true)]
    [InlineData("thermal drawer", true)]
    [InlineData("may quet", false)]
    [InlineData("100%", false)]
    [InlineData("_", false)]
    public async Task SearchIgnoresAccentsAndWordOrderAsync(string search, bool isFound)
    {
        var request = NewRequest();
        await CreateAsync(request with
        {
            Vi = request.Vi with { Name = "Máy in nhiệt kèm ngăn kéo đựng tiền" },
            En = request.En with { Name = "Thermal printer with cash drawer" },
        });

        var result = await SearchAsync($"categoryId={_categoryId}&search={Uri.EscapeDataString(search)}");

        Assert.Equal(isFound ? 1 : 0, result.TotalCount);
    }

    [Fact]
    public async Task SearchFindsPartOfASkuAsync()
    {
        var created = await CreateAsync(NewRequest());

        var result = await SearchAsync($"search={created.Sku[2..].ToLowerInvariant()}");

        Assert.Equal([created.Id], result.Items.Select(item => item.Id));
    }

    [Theory]
    [InlineData("page=0")]
    [InlineData("page=2147483647")]
    [InlineData("pageSize=101")]
    [InlineData("pageSize=0")]
    public async Task InvalidPagesAreRejectedAsync(string query)
    {
        using var response = await _client.GetAsync(new Uri($"{_path}?{query}", UriKind.Relative));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UnknownProductIsNotFoundAsync()
    {
        using var read = await _client.GetAsync(PathOf(999_999));
        using var edited = await _client.PutAsJsonAsync(PathOf(999_999), NewRequest());

        Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, edited.StatusCode);
    }

    [Theory]
    [InlineData(RoleNames.Sales)]
    [InlineData(RoleNames.Warehouse)]
    public async Task OnlyAdministratorsMayManageProductsAsync(string role)
    {
        using var client = await api.CreateSignedInClientAsync(role);

        using var read = await client.GetAsync(_path);
        using var created = await client.PostAsJsonAsync(_path, NewRequest());
        using var edited = await client.PutAsJsonAsync(PathOf(1), NewRequest());

        Assert.All([read, created, edited], item => Assert.Equal(HttpStatusCode.Forbidden, item.StatusCode));
    }

    [Fact]
    public async Task TrackingCanOnlyChangeAtZeroAndIsPreservedWhenOmittedAsync()
    {
        using var invalid = await _client.PostAsJsonAsync(_path, NewRequest() with { TracksSerials = true });
        Assert.Contains("tracksSerials", await ReadErrorFieldsAsync(invalid));

        var product = await CreateAsync(NewRequest());
        Assert.False(product.TracksSerials);
        using var edit = await _client.PutAsJsonAsync(PathOf(product.Id),
            ToRequest(product) with { TracksSerials = true, Stock = 0 });
        Assert.Contains("tracksSerials", await ReadErrorFieldsAsync(edit));
        product = await UpdateAsync(product.Id, ToRequest(product) with { Stock = 0 });
        product = await UpdateAsync(product.Id, ToRequest(product) with { TracksSerials = true });
        Assert.True(product.TracksSerials);
        product = await UpdateAsync(product.Id, ToRequest(product));
        Assert.True((await _client.GetFromJsonAsync<ProductDto>(PathOf(product.Id)))!.TracksSerials);
        using var correction = await _client.PutAsJsonAsync(PathOf(product.Id), ToRequest(product) with { Stock = 1 });
        Assert.Contains("stock", await ReadErrorFieldsAsync(correction));
        product = await UpdateAsync(product.Id, ToRequest(product) with { TracksSerials = false });
        Assert.False(product.TracksSerials);
    }

    [Fact]
    public async Task AnInStockSerialAloneBlocksTogglingEvenIfTheBalanceIsZeroAsync()
    {
        var created = await CreateAsync(NewRequest() with { Stock = 0, TracksSerials = true });
        await using var context = CreateContext();
        var product = await context.Products.SingleAsync(item => item.Id == created.Id);
        var admin = ApiFixture.EmailFor(RoleNames.Administrator);
        var userId = await context.Users.Where(user => user.Email == admin).Select(user => user.Id).SingleAsync();
        var receipt = product.ReceiveStock(1, null, userId, DateTimeOffset.UtcNow);
        context.Serials.Add(Serial.Receive("IN-STOCK", receipt));
        await context.SaveChangesAsync();

        // Simulate an inconsistent balance to exercise the serial guard independently of confirmed orders.
        await context.Products.Where(item => item.Id == created.Id)
            .ExecuteUpdateAsync(update => update.SetProperty(item => item.Stock, 0));
        var current = (await _client.GetFromJsonAsync<ProductDto>(PathOf(created.Id)))!;
        using var response = await _client.PutAsJsonAsync(PathOf(created.Id), ToRequest(current) with { TracksSerials = false });
        Assert.Contains("tracksSerials", await ReadErrorFieldsAsync(response));
    }

    private static Uri PathOf(int id) => new($"/api/admin/products/{id}", UriKind.Relative);

    private static SaveProductRequest ToRequest(ProductDto product) => new(
        product.Sku,
        product.CategoryId,
        product.BrandId,
        product.Stock,
        product.WarrantyMonths,
        product.IsQuoteOnly,
        product.IsActive,
        product.PriceVnd,
        product.PriceUsd,
        new(product.Specs),
        product.Vi,
        product.En,
        product.Version,
        product.VideoUrl);

    private static async Task<string[]> ReadErrorFieldsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return [.. problem.GetProperty("errors").EnumerateObject().Select(error => error.Name)];
    }

    private static async Task<string[]> ReadTakenFieldsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return [.. problem.GetProperty("fields").EnumerateArray().Select(field => field.GetString()!)];
    }

    /// <summary>A valid product with its own SKU and slugs.</summary>
    private SaveProductRequest NewRequest()
    {
        var number = Interlocked.Increment(ref _lastNumber);
        return new(
            $"T-{number:D4}X", _categoryId, _brandId, 12, 24, false, true, 1_290_000, 52.5m, [],
            new($"Sản phẩm {number}", $"san-pham-{number}", "Mô tả"),
            new($"Product {number}", $"product-{number}", string.Empty));
    }

    private async Task<HttpResponseMessage> PostWithAsync(string property, JsonNode? value)
    {
        var body = JsonSerializer.SerializeToNode(NewRequest(), JsonSerializerOptions.Web)!.AsObject();
        body.Remove(property);
        if (value is not null)
        {
            body[property] = value;
        }

        return await _client.PostAsJsonAsync(_path, body);
    }

    private async Task<ProductDto> CreateAsync(SaveProductRequest request)
    {
        using var response = await _client.PostAsJsonAsync(_path, request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<ProductDto> UpdateAsync(int id, SaveProductRequest request)
    {
        using var response = await _client.PutAsJsonAsync(PathOf(id), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<PagedResult<ProductSummaryDto>> SearchAsync(string query) =>
        (await _client.GetFromJsonAsync<PagedResult<ProductSummaryDto>>(
            new Uri($"{_path}?{query}", UriKind.Relative)))!;

    private ShopDbContext CreateContext() =>
        api.Services.CreateScope().ServiceProvider.GetRequiredService<ShopDbContext>();

    private static readonly Uri _draftPath = new("/api/admin/products/description-draft", UriKind.Relative);
    private static readonly Uri _statusPath = new("/api/admin/products/description-draft/status", UriKind.Relative);

    private ProductDescriptionDraftRequest DraftRequest() => new("POS-4821", _brandId, _categoryId, true, 12,
        new() { ["paperWidth"] = ["80mm", "1,5"] }, new("Máy in 58"), new("Printer 3.5"));

    [Fact]
    public async Task DraftUsesOnlyFormFactsAndFlagsNewNumbersOnceAsync()
    {
        api.Chat.ThenAnswer("""
            ```json
            {"vi":"  POS-4821 80 58 12 1,5 6.25 987654321  ","en":"3.5 6.25 7,25"}
            ```
            """);
        using var response = await _client.PostAsJsonAsync(_draftPath, DraftRequest());
        response.EnsureSuccessStatusCode();
        var draft = await response.Content.ReadFromJsonAsync<ProductDescriptionDraft>();
        Assert.NotNull(draft);
        Assert.Equal("POS-4821 80 58 12 1,5 6.25 987654321", draft.Vi);
        Assert.Equal("3.5 6.25 7,25", draft.En);
        Assert.Equal(["6.25", "987654321", "7,25"], draft.UnsupportedNumbers);

        var messages = Assert.Single(api.Chat.Calls);
        Assert.Equal(2, messages.Count);
        foreach (var rule in new[] { "point-of-sale", "Vietnamese", "English", "60-140 words", "2-3 short paragraphs",
            "plain text", "markdown", "lists", "headings", "emoji", "only the facts", "specs", "numbers", "prices",
            "stock", "delivery", "certifications", "comparisons", "superlatives", "best", "number one", "promises",
            "contact details", "leave it out", "quote-only", "JSON" })
        {
            Assert.Contains(rule, messages[0].Text, StringComparison.Ordinal);
        }
        var facts = JsonNode.Parse(messages[1].Text)!.AsObject();
        Assert.Equal(7, facts.Count);
        Assert.Equal("POS-4821", facts["sku"]!.GetValue<string>());
        Assert.Equal($"Hiệu {_categoryId}", facts["brand"]!.GetValue<string>());
        Assert.Equal($"Danh mục {_categoryId}", facts["category"]!["vi"]!.GetValue<string>());
        Assert.NotEmpty(facts["category"]!["en"]!.GetValue<string>());
        Assert.Equal("Máy in 58", facts["product"]!["vi"]!.GetValue<string>());
        Assert.Equal("Printer 3.5", facts["product"]!["en"]!.GetValue<string>());
        Assert.True(facts["isQuoteOnly"]!.GetValue<bool>());
        Assert.Equal(12, facts["warrantyMonths"]!.GetValue<int>());
        Assert.Equal("80mm", facts["specs"]!["Khổ giấy (paperWidth)"]![0]!.GetValue<string>());
    }

    [Theory]
    [InlineData("bad json")]
    [InlineData("""{"vi":" ","en":"ok"}""")]
    [InlineData("""{"vi":"ok","en":"ok","extra":1}""")]
    [InlineData("""{"vi":"ok","vi":"again","en":"ok"}""")]
    [InlineData("""{"vi":null,"en":"ok"}""")]
    public async Task InvalidDraftGetsOnlyOneRetryAsync(string invalid)
    {
        api.Chat.ThenAnswer(invalid);
        api.Chat.ThenAnswer(JsonSerializer.Serialize(new { vi = "OK", en = new string('x', 2001) }));
        using var response = await _client.PostAsJsonAsync(_draftPath, DraftRequest());
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("unavailable", (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("reason").GetString());
        Assert.Equal(2, api.Chat.Calls.Count);
    }

    [Theory]
    [InlineData(HttpStatusCode.BadGateway, 2)]
    [InlineData(HttpStatusCode.TooManyRequests, 1)]
    public async Task OnlyServerErrorsGetAnotherCallAsync(HttpStatusCode status, int calls)
    {
        api.Chat.Then(_ => throw new HttpRequestException("Provider error", null, status));
        api.Chat.ThenAnswer("""{"vi":"Máy in","en":"Printer"}""");
        using var response = await _client.PostAsJsonAsync(_draftPath, DraftRequest());
        Assert.Equal(calls == 2 ? HttpStatusCode.OK : HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal(calls, api.Chat.Calls.Count);
    }

    [Fact]
    public async Task InvalidDraftFactsNeverReachTheModelAsync()
    {
        var request = DraftRequest();
        foreach (var invalid in new[] { request with { BrandId = -1 }, request with { CategoryId = -1 },
            request with { Sku = "?" }, request with { WarrantyMonths = 121 }, request with { Vi = new("") },
            request with { En = new(new string('x', 201)) }, request with { Specs = new() { ["invalid"] = ["x"] } },
            request with { Specs = new() { ["paperWidth"] = [new string('x', 101)] } } })
        {
            using var response = await _client.PostAsJsonAsync(_draftPath, invalid);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }
        Assert.Empty(api.Chat.Calls);
    }

    [Fact]
    public async Task DisabledDraftsIgnoreAnAvailableClientAsync()
    {
        var options = api.Services.GetRequiredService<IOptions<AiOptions>>().Value;
        var enabled = options.Enabled;
        options.Enabled = false;
        try
        {
            Assert.False((await _client.GetFromJsonAsync<JsonElement>(_statusPath)).GetProperty("available").GetBoolean());
            using var response = await _client.PostAsJsonAsync(_draftPath, DraftRequest());
            Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
            Assert.Empty(api.Chat.Calls);
        }
        finally
        {
            options.Enabled = enabled;
        }
    }

    [Fact]
    public async Task ParseFailureCanRecoverWithPlainJsonAsync()
    {
        api.Chat.ThenAnswer("not JSON");
        api.Chat.ThenAnswer("""{"vi":" Máy in ","en":" Printer "}""");
        using var response = await _client.PostAsJsonAsync(_draftPath, DraftRequest());
        response.EnsureSuccessStatusCode();
        var draft = await response.Content.ReadFromJsonAsync<ProductDescriptionDraft>();
        Assert.NotNull(draft);
        Assert.Equal("Máy in", draft.Vi);
        Assert.Equal("Printer", draft.En);
        Assert.Empty(draft.UnsupportedNumbers);
        Assert.Equal(2, api.Chat.Calls.Count);
    }

    [Fact]
    public async Task DraftStatusReflectsAvailabilityAsync()
    {
        Assert.True((await _client.GetFromJsonAsync<JsonElement>(_statusPath)).GetProperty("available").GetBoolean());
        api.ChatProvider.Enabled = false;
        Assert.False((await _client.GetFromJsonAsync<JsonElement>(_statusPath)).GetProperty("available").GetBoolean());
        using var response = await _client.PostAsJsonAsync(_draftPath, DraftRequest());
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Empty(api.Chat.Calls);
    }

    [Theory]
    [InlineData(RoleNames.Sales)]
    [InlineData(RoleNames.Warehouse)]
    public async Task OnlyAdminsCanDraftAsync(string role)
    {
        using var client = await api.CreateSignedInClientAsync(role);
        using var status = await client.GetAsync(_statusPath);
        using var response = await client.PostAsJsonAsync(_draftPath, DraftRequest());
        Assert.Equal(HttpStatusCode.Forbidden, status.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    private async Task<(int CategoryId, int BrandId)> AddCategoryAndBrandAsync()
    {
        await using var context = CreateContext();
        var key = Guid.NewGuid().ToString("N");
        var vietnamese = new CategoryTranslation { Language = Language.Vi, Name = key, Slug = key };
        var category = new Category
        {
            Translations = { vietnamese, new CategoryTranslation { Language = Language.En, Name = key, Slug = key } },
        };
        var brand = new Brand { Name = key, Slug = key };
        context.AddRange(category, brand);
        await context.SaveChangesAsync();
        vietnamese.Name = $"Danh mục {category.Id}";
        brand.Name = $"Hiệu {category.Id}";
        await context.SaveChangesAsync();
        return (category.Id, brand.Id);
    }
}
