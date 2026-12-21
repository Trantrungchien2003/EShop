using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Common;
using Shop.Application.Discounts;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class DiscountsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _path = new("/api/admin/discounts", UriKind.Relative);

    private static readonly Uri _productsPath = new("/api/admin/products", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = CreateJsonOptions();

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
    public async Task CreateForSeveralProductsReturnsIdsAndListsWithSalePricesAsync()
    {
        var first = await CreateProductAsync();
        var second = await CreateProductAsync(isActive: false);
        var startAt = DateTimeOffset.UtcNow.AddDays(1);
        var endAt = startAt.AddDays(3);

        using var response = await _client.PostAsJsonAsync(
            _path, new CreateDiscountsRequest([first.Id, second.Id], 15, startAt, endAt));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var ids = await response.Content.ReadFromJsonAsync<int[]>();
        Assert.NotNull(ids);
        Assert.Equal(2, ids.Length);

        var list = await SearchAsync($"search={first.Sku}");
        var item = Assert.Single(list.Items);
        Assert.Equal(ids[0], item.Id);
        Assert.Equal(first.Id, item.ProductId);
        Assert.Equal(DiscountStatus.Upcoming, item.Status);
        Assert.Equal((1_290_000m, 52m), (item.PriceVnd, item.PriceUsd));
        Assert.Equal((1_097_000m, 44.20m), (item.SalePriceVnd, item.SalePriceUsd));
    }

    [Fact]
    public async Task GetReturnsDiscountOrNotFoundAsync()
    {
        var product = await CreateProductAsync();
        var startAt = DateTimeOffset.UtcNow.AddDays(1);
        var endAt = startAt.AddDays(3);
        var id = (await CreateDiscountsAsync([product.Id], 15, startAt, endAt))[0];

        using var found = await _client.GetAsync(PathOf(id));
        using var missing = await _client.GetAsync(PathOf(999_999));

        Assert.Equal(HttpStatusCode.OK, found.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);

        var discount = await found.Content.ReadFromJsonAsync<DiscountDto>(_jsonOptions);
        Assert.NotNull(discount);
        Assert.Equal(id, discount.Id);
        Assert.Equal(product.Id, discount.ProductId);
        Assert.Equal(product.Sku, discount.Sku);
        Assert.Equal(15, discount.Percent);
        Assert.Equal(DiscountStatus.Upcoming, discount.Status);
        Assert.Equal((1_290_000m, 52m), (discount.PriceVnd, discount.PriceUsd));
        Assert.Equal((1_097_000m, 44.20m), (discount.SalePriceVnd, discount.SalePriceUsd));
    }

    [Fact]
    public async Task InvalidProductsAreReportedTogetherAndNothingIsSavedAsync()
    {
        var valid = await CreateProductAsync();
        var quoteOnly = await CreateProductAsync(isQuoteOnly: true);
        var overlapping = await CreateProductAsync();
        var tiny = await CreateProductAsync(priceVnd: 600, priceUsd: 52);
        var startAt = DateTimeOffset.UtcNow.AddDays(2);
        var endAt = startAt.AddDays(3);
        await InsertDiscountAsync(overlapping.Id, 10, startAt.AddHours(-1), endAt.AddHours(-1));

        using var response = await _client.PostAsJsonAsync(
            _path,
            new CreateDiscountsRequest([valid.Id, quoteOnly.Id, 999_999, overlapping.Id, tiny.Id], 10, startAt, endAt));

        var errors = await ReadErrorsAsync(response);
        Assert.Equal(["quoteOnly"], errors[$"products.{quoteOnly.Id}"]);
        Assert.Equal(["notFound"], errors["products.999999"]);
        Assert.Equal(["overlap"], errors[$"products.{overlapping.Id}"]);
        Assert.Equal(["priceTooLow"], errors[$"products.{tiny.Id}"]);
        Assert.DoesNotContain($"products.{valid.Id}", errors.Keys);

        await using var context = CreateContext();
        Assert.False(await context.ProductDiscounts.AnyAsync(item => item.ProductId == valid.Id));
    }

    [Fact]
    public async Task TouchingSalesAreAllowedAsync()
    {
        var product = await CreateProductAsync();
        var firstStart = DateTimeOffset.UtcNow.AddDays(1);
        var firstEnd = firstStart.AddDays(2);
        var secondEnd = firstEnd.AddDays(2);

        using var first = await _client.PostAsJsonAsync(
            _path, new CreateDiscountsRequest([product.Id], 10, firstStart, firstEnd));
        using var second = await _client.PostAsJsonAsync(
            _path, new CreateDiscountsRequest([product.Id], 20, firstEnd, secondEnd));

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
    }

    [Fact]
    public async Task StartInThePastAndEndNotAfterStartAreRefusedAsync()
    {
        var product = await CreateProductAsync();
        var past = DateTimeOffset.UtcNow.AddMinutes(-5);

        using var pastStart = await _client.PostAsJsonAsync(
            _path, new CreateDiscountsRequest([product.Id], 10, past, DateTimeOffset.UtcNow.AddDays(1)));
        var start = DateTimeOffset.UtcNow.AddDays(1);
        using var badEnd = await _client.PostAsJsonAsync(
            _path, new CreateDiscountsRequest([product.Id], 10, start, start));

        Assert.Equal(["startAt"], (await ReadErrorsAsync(pastStart)).Keys.ToArray());
        Assert.Equal(["endAt"], (await ReadErrorsAsync(badEnd)).Keys.ToArray());
    }

    [Fact]
    public async Task UpdateRulesApplyToUpcomingRunningAndEndedSalesAsync()
    {
        var product = await CreateProductAsync();
        var now = DateTimeOffset.UtcNow;

        var upcomingId = (await CreateDiscountsAsync([product.Id], 10, now.AddDays(5), now.AddDays(7)))[0];
        var newStart = now.AddDays(6);
        var newEnd = now.AddDays(8);
        using var updatedUpcoming = await _client.PutAsJsonAsync(
            PathOf(upcomingId), new UpdateDiscountRequest(20, newStart, newEnd));
        Assert.Equal(HttpStatusCode.NoContent, updatedUpcoming.StatusCode);

        var runningStart = now.AddHours(-2);
        var runningId = await InsertDiscountAsync(product.Id, 15, runningStart, now.AddDays(1));
        using var badRunning = await _client.PutAsJsonAsync(
            PathOf(runningId), new UpdateDiscountRequest(25, runningStart.AddMinutes(1), now.AddMinutes(-1)));
        var runningErrors = await ReadErrorsAsync(badRunning);
        Assert.Equal(["endAt", "percent", "startAt"], runningErrors.Keys.Order().ToArray());

        using var overlapRunning = await _client.PutAsJsonAsync(
            PathOf(runningId), new UpdateDiscountRequest(15, runningStart, newStart.AddHours(1)));
        var overlapErrors = await ReadErrorsAsync(overlapRunning);
        Assert.Equal(["overlap"], overlapErrors[$"products.{product.Id}"]);

        using var extendedRunning = await _client.PutAsJsonAsync(
            PathOf(runningId), new UpdateDiscountRequest(15, runningStart, now.AddDays(2)));
        Assert.Equal(HttpStatusCode.NoContent, extendedRunning.StatusCode);

        var endedId = await InsertDiscountAsync(product.Id, 10, now.AddDays(-5), now.AddDays(-1));
        using var updatedEnded = await _client.PutAsJsonAsync(
            PathOf(endedId), new UpdateDiscountRequest(10, now.AddDays(10), now.AddDays(11)));
        Assert.Equal(["endAt"], (await ReadErrorsAsync(updatedEnded)).Keys.ToArray());

        using var missing = await _client.PutAsJsonAsync(
            PathOf(999_999), new UpdateDiscountRequest(10, now.AddDays(1), now.AddDays(2)));
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task EndOnlyStopsARunningSaleAsync()
    {
        var product = await CreateProductAsync();
        var now = DateTimeOffset.UtcNow;
        var runningId = await InsertDiscountAsync(product.Id, 15, now.AddHours(-1), now.AddDays(2));
        var upcomingId = await InsertDiscountAsync(product.Id, 10, now.AddDays(3), now.AddDays(4));
        var endedId = await InsertDiscountAsync(product.Id, 10, now.AddDays(-3), now.AddDays(-1));

        using var endedRunning = await _client.PostAsync(EndPathOf(runningId), content: null);
        using var endedUpcoming = await _client.PostAsync(EndPathOf(upcomingId), content: null);
        using var endedAgain = await _client.PostAsync(EndPathOf(endedId), content: null);
        using var missing = await _client.PostAsync(EndPathOf(999_999), content: null);

        Assert.Equal(HttpStatusCode.NoContent, endedRunning.StatusCode);
        Assert.Equal(["status"], (await ReadErrorsAsync(endedUpcoming)).Keys.ToArray());
        Assert.Equal(["status"], (await ReadErrorsAsync(endedAgain)).Keys.ToArray());
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);

        await using var context = CreateContext();
        var saved = await context.ProductDiscounts.SingleAsync(item => item.Id == runningId);
        Assert.Equal(DiscountStatus.Ended, saved.StatusAt(DateTimeOffset.UtcNow));
    }

    [Fact]
    public async Task DeleteOnlyRemovesAnUpcomingSaleAsync()
    {
        var product = await CreateProductAsync();
        var now = DateTimeOffset.UtcNow;
        var upcomingId = await InsertDiscountAsync(product.Id, 10, now.AddDays(3), now.AddDays(4));
        var runningId = await InsertDiscountAsync(product.Id, 15, now.AddHours(-1), now.AddDays(1));
        var endedId = await InsertDiscountAsync(product.Id, 10, now.AddDays(-3), now.AddDays(-1));

        using var deletedUpcoming = await _client.DeleteAsync(PathOf(upcomingId));
        using var deletedRunning = await _client.DeleteAsync(PathOf(runningId));
        using var deletedEnded = await _client.DeleteAsync(PathOf(endedId));
        using var missing = await _client.DeleteAsync(PathOf(999_999));

        Assert.Equal(HttpStatusCode.NoContent, deletedUpcoming.StatusCode);
        Assert.Equal(["status"], (await ReadErrorsAsync(deletedRunning)).Keys.ToArray());
        Assert.Equal(["status"], (await ReadErrorsAsync(deletedEnded)).Keys.ToArray());
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);

        await using var context = CreateContext();
        Assert.False(await context.ProductDiscounts.AnyAsync(item => item.Id == upcomingId));
    }

    [Fact]
    public async Task ListFiltersByStatusAndSearchWithExpectedOrderAsync()
    {
        var marker = $"M{Interlocked.Increment(ref _lastNumber)}";
        var first = await CreateProductAsync(viName: $"Máy in {marker} một");
        var second = await CreateProductAsync(viName: $"Máy in {marker} hai");
        var now = DateTimeOffset.UtcNow;

        var runningLater = await InsertDiscountAsync(first.Id, 10, now.AddHours(-2), now.AddDays(3));
        var runningSooner = await InsertDiscountAsync(second.Id, 15, now.AddHours(-1), now.AddDays(1));
        var upcomingLater = await InsertDiscountAsync(first.Id, 10, now.AddDays(10), now.AddDays(12));
        var upcomingSooner = await InsertDiscountAsync(second.Id, 15, now.AddDays(5), now.AddDays(6));
        var endedEarlier = await InsertDiscountAsync(first.Id, 10, now.AddDays(-10), now.AddDays(-5));
        var endedRecent = await InsertDiscountAsync(second.Id, 15, now.AddDays(-4), now.AddDays(-1));

        var running = await SearchAsync($"status=running&search=may+{marker}");
        var upcoming = await SearchAsync($"status=upcoming&search=may+{marker}");
        var ended = await SearchAsync($"status=ended&search=may+{marker}");
        var all = await SearchAsync($"search={first.Sku}");

        Assert.Equal([runningSooner, runningLater], running.Items.Select(item => item.Id));
        Assert.Equal([upcomingSooner, upcomingLater], upcoming.Items.Select(item => item.Id));
        Assert.Equal([endedRecent, endedEarlier], ended.Items.Select(item => item.Id));
        Assert.Equal([upcomingLater, runningLater, endedEarlier], all.Items.Select(item => item.Id));
    }

    [Theory]
    [InlineData(RoleNames.Sales)]
    [InlineData(RoleNames.Warehouse)]
    public async Task NonAdministratorsGetForbiddenAsync(string role)
    {
        using var client = await api.CreateSignedInClientAsync(role);
        var startAt = DateTimeOffset.UtcNow.AddDays(1);
        var endAt = startAt.AddDays(1);

        using var list = await client.GetAsync(_path);
        using var created = await client.PostAsJsonAsync(_path, new CreateDiscountsRequest([1], 10, startAt, endAt));
        using var updated = await client.PutAsJsonAsync(PathOf(1), new UpdateDiscountRequest(10, startAt, endAt));
        using var ended = await client.PostAsync(EndPathOf(1), content: null);
        using var deleted = await client.DeleteAsync(PathOf(1));

        Assert.All(
            [list, created, updated, ended, deleted],
            response => Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode));
    }

    [Fact]
    public async Task PublicListShowsRunningSaleAndHidesUpcomingSaleAsync()
    {
        var runningProduct = await CreateProductAsync(priceVnd: 1_290_000, priceUsd: 52);
        var upcomingProduct = await CreateProductAsync(priceVnd: 1_000_000, priceUsd: 40);
        var now = DateTimeOffset.UtcNow;
        var runningEnd = now.AddDays(2);
        await InsertDiscountAsync(runningProduct.Id, 15, now.AddHours(-1), runningEnd);
        await InsertDiscountAsync(upcomingProduct.Id, 20, now.AddDays(1), now.AddDays(3));

        using var customer = api.CreateHttpsClient();
        var page = await customer.GetFromJsonAsync<PagedResult<ProductCardDto>>(
            new Uri("/api/products?language=vi&pageSize=100", UriKind.Relative));
        Assert.NotNull(page);

        var runningCard = Assert.Single(page.Items, item => item.Id == runningProduct.Id);
        Assert.Equal((1_290_000m, 52m), (runningCard.PriceVnd, runningCard.PriceUsd));
        Assert.NotNull(runningCard.Sale);
        Assert.Equal((15, 1_097_000m, 44.20m), (runningCard.Sale.Percent, runningCard.Sale.PriceVnd, runningCard.Sale.PriceUsd));
        Assert.Equal(runningEnd, runningCard.Sale.EndAt);

        var upcomingCard = Assert.Single(page.Items, item => item.Id == upcomingProduct.Id);
        Assert.Null(upcomingCard.Sale);
    }

    // With the same start time, the unique index can refuse the second sale before the version does.
    [Theory]
    [InlineData(0)]
    [InlineData(1)]
    public async Task ConcurrentOverlappingSavesThrowOutdatedVersionAsync(int hoursLater)
    {
        var product = await CreateProductAsync();
        var startAt = DateTimeOffset.UtcNow.AddDays(1);
        var endAt = startAt.AddDays(2);

        await using var firstScope = api.Services.CreateAsyncScope();
        await using var secondScope = api.Services.CreateAsyncScope();
        var firstRepo = firstScope.ServiceProvider.GetRequiredService<IDiscountRepository>();
        var secondRepo = secondScope.ServiceProvider.GetRequiredService<IDiscountRepository>();

        var firstProduct = Assert.Single(await firstRepo.FindProductsAsync([product.Id], CancellationToken.None));
        var secondProduct = Assert.Single(await secondRepo.FindProductsAsync([product.Id], CancellationToken.None));

        Assert.Empty(await firstRepo.FindOverlappingProductIdsAsync([product.Id], startAt, endAt, null, CancellationToken.None));
        Assert.Empty(await secondRepo.FindOverlappingProductIdsAsync([product.Id], startAt.AddHours(hoursLater), endAt, null, CancellationToken.None));

        firstProduct.Discounts.Add(new ProductDiscount { Percent = 10, StartAt = startAt, EndAt = endAt });
        firstRepo.TouchProduct(firstProduct);
        await firstRepo.SaveChangesAsync(CancellationToken.None);

        secondProduct.Discounts.Add(new ProductDiscount { Percent = 15, StartAt = startAt.AddHours(hoursLater), EndAt = endAt });
        secondRepo.TouchProduct(secondProduct);
        await Assert.ThrowsAsync<OutdatedVersionException>(() => secondRepo.SaveChangesAsync(CancellationToken.None));
    }

    [Fact]
    public async Task ProductFormOpenedBeforeSaleCreationAnswersPreconditionFailedAsync()
    {
        var opened = await CreateProductAsync();
        var startAt = DateTimeOffset.UtcNow.AddDays(1);
        await CreateDiscountsAsync([opened.Id], 10, startAt, startAt.AddDays(1));

        var saveRequest = new SaveProductRequest(
            opened.Sku,
            opened.CategoryId,
            opened.BrandId,
            opened.Stock,
            opened.WarrantyMonths,
            opened.IsQuoteOnly,
            opened.IsActive,
            opened.PriceVnd,
            opened.PriceUsd,
            new(opened.Specs),
            opened.Vi,
            opened.En,
            opened.Version);
        using var response = await _client.PutAsJsonAsync(
            new Uri($"/api/admin/products/{opened.Id}", UriKind.Relative), saveRequest);

        Assert.Equal(HttpStatusCode.PreconditionFailed, response.StatusCode);
    }

    private static Uri PathOf(int id) => new($"/api/admin/discounts/{id}", UriKind.Relative);

    private static Uri EndPathOf(int id) => new($"/api/admin/discounts/{id}/end", UriKind.Relative);

    private static JsonSerializerOptions CreateJsonOptions()
    {
        JsonSerializerOptions options = new(JsonSerializerDefaults.Web);
        options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));
        return options;
    }

    private static async Task<Dictionary<string, string[]>> ReadErrorsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return problem.GetProperty("errors")
            .EnumerateObject()
            .ToDictionary(
                property => property.Name,
                property => property.Value.EnumerateArray().Select(item => item.GetString()!).ToArray());
    }

    private async Task<int[]> CreateDiscountsAsync(
        int[] productIds, int percent, DateTimeOffset? startAt, DateTimeOffset endAt)
    {
        using var response = await _client.PostAsJsonAsync(
            _path, new CreateDiscountsRequest(productIds, percent, startAt, endAt));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<int[]>())!;
    }

    private async Task<PagedResult<DiscountDto>> SearchAsync(string query) =>
        (await _client.GetFromJsonAsync<PagedResult<DiscountDto>>(
            new Uri($"{_path}?{query}", UriKind.Relative), _jsonOptions))!;

    private async Task<ProductDto> CreateProductAsync(
        bool isQuoteOnly = false,
        bool isActive = true,
        decimal priceVnd = 1_290_000,
        decimal priceUsd = 52,
        string? viName = null)
    {
        var number = Interlocked.Increment(ref _lastNumber);
        var request = new SaveProductRequest(
            $"D-{number:D4}X",
            _categoryId,
            _brandId,
            10,
            12,
            isQuoteOnly,
            isActive,
            isQuoteOnly ? null : priceVnd,
            isQuoteOnly ? null : priceUsd,
            [],
            new(viName ?? $"Sản phẩm giảm giá {number}", $"san-pham-giam-gia-{number}", string.Empty),
            new($"Discounted product {number}", $"discounted-product-{number}", string.Empty));
        using var response = await _client.PostAsJsonAsync(_productsPath, request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<int> InsertDiscountAsync(
        int productId, int percent, DateTimeOffset startAt, DateTimeOffset endAt)
    {
        await using var context = CreateContext();
        var product = await context.Products.SingleAsync(item => item.Id == productId);
        var discount = new ProductDiscount { Percent = percent, StartAt = startAt, EndAt = endAt };
        product.Discounts.Add(discount);
        await context.SaveChangesAsync();
        return discount.Id;
    }

    private ShopDbContext CreateContext() =>
        api.Services.CreateScope().ServiceProvider.GetRequiredService<ShopDbContext>();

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
        return (category.Id, brand.Id);
    }
}
