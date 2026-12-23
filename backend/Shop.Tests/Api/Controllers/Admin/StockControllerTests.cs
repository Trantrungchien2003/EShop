using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Stock;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class StockControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _receipts = PathOf("/receipts");

    private static readonly Uri _removals = PathOf("/removals");

    [Fact]
    public async Task ReceiptsAndRemovalsChangeVersionAndKeepHistoryNewestFirstAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var product = await AddProductAsync("HISTORY", 3);
        var productId = product.Id;
        var before = product.Version;
        using var received = await client.PostAsJsonAsync(_receipts, new { productId, quantity = 5, note = " Delivery " });
        await AssertStockAsync(received, productId, 8);
        var afterReceipt = await CheckBalanceAsync(productId, 8);
        Assert.NotEqual(before, afterReceipt);

        using var removed = await client.PostAsJsonAsync(_removals,
            new { productId, quantity = 2, reason = "returnedToSupplier" });
        await AssertStockAsync(removed, productId, 6);
        Assert.NotEqual(afterReceipt, await CheckBalanceAsync(productId, 6));

        var first = await client.GetFromJsonAsync<JsonElement>(PathOf($"/{productId}/movements?pageSize=2"));
        var details = first.GetProperty("product").Deserialize<StockProductDto>(JsonSerializerOptions.Web);
        Assert.Equal(new StockProductDto(productId, product.Sku, "Máy in HISTORY", 6), details);
        Assert.Equal(3, first.GetProperty("total").GetInt32());
        Assert.Equal(1, first.GetProperty("page").GetInt32());
        Assert.Equal(2, first.GetProperty("pageSize").GetInt32());
        var items = first.GetProperty("items");
        Assert.Equal(2, items.GetArrayLength());
        Assert.Equal("removal", items[0].GetProperty("kind").GetString());
        Assert.Equal("returnedToSupplier", items[0].GetProperty("reason").GetString());
        Assert.Equal(-2, items[0].GetProperty("quantity").GetInt32());
        Assert.Equal(6, items[0].GetProperty("stockAfter").GetInt32());
        Assert.Equal("receipt", items[1].GetProperty("kind").GetString());
        Assert.Equal("Delivery", items[1].GetProperty("note").GetString());
        Assert.Equal(5, items[1].GetProperty("quantity").GetInt32());
        Assert.Equal(8, items[1].GetProperty("stockAfter").GetInt32());
        Assert.Null(items[1].GetProperty("reason").GetString());
        Assert.All(items.EnumerateArray(), item =>
        {
            Assert.True(item.GetProperty("id").GetInt32() > 0);
            Assert.Equal(ApiFixture.EmailFor(RoleNames.Warehouse), item.GetProperty("userEmail").GetString());
            Assert.Null(item.GetProperty("orderCode").GetString());
        });
        Assert.True(items[0].GetProperty("createdAt").GetDateTimeOffset() >= items[1].GetProperty("createdAt").GetDateTimeOffset());

        var next = await client.GetFromJsonAsync<JsonElement>(PathOf($"/{productId}/movements?page=2&pageSize=2"));
        var opening = Assert.Single(next.GetProperty("items").EnumerateArray());
        Assert.Equal("opening", opening.GetProperty("kind").GetString());
        Assert.Null(opening.GetProperty("userEmail").GetString());
    }

    [Fact]
    public async Task EmptyStockAcceptsMaximumReceiptAndRemovalAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var productId = (await AddProductAsync("LIMIT", 0)).Id;
        var empty = await client.GetFromJsonAsync<JsonElement>(PathOf($"/{productId}/movements"));
        Assert.Equal(0, empty.GetProperty("total").GetInt32());

        using var receipt = await client.PostAsJsonAsync(_receipts,
            new { productId, quantity = 100_000, note = new string('a', 500) });
        await AssertStockAsync(receipt, productId, 100_000);
        await CheckBalanceAsync(productId, 100_000);
        using var removal = await client.PostAsJsonAsync(_removals,
            new { productId, quantity = 100_000, reason = "damaged" });
        await AssertStockAsync(removal, productId, 0);
        await CheckBalanceAsync(productId, 0);
    }

    [Fact]
    public async Task InvalidChangesSaveNothingAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var product = await AddProductAsync("INVALID", 2);
        var productId = product.Id;
        using var tooMany = await client.PostAsJsonAsync(_removals, new { productId, quantity = 3, reason = "lost" });
        Assert.Equal(HttpStatusCode.Conflict, tooMany.StatusCode);
        var conflict = await tooMany.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("notEnoughStock", conflict.GetProperty("reason").GetString());
        Assert.Equal(2, conflict.GetProperty("stock").GetInt32());

        using var other = await client.PostAsJsonAsync(_removals, new { productId, quantity = 1, reason = "other", note = " " });
        Assert.Equal(HttpStatusCode.BadRequest, other.StatusCode);
        var error = await other.Content.ReadFromJsonAsync<JsonElement>();
        Assert.NotEmpty(error.GetProperty("errors").GetProperty("note").EnumerateArray());

        foreach (var path in new[] { _receipts, _removals })
        {
            foreach (var quantity in new[] { -1, 0, 100_001 })
            {
                using var invalid = await client.PostAsJsonAsync(path, new { productId, quantity, reason = "damaged" });
                Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
            }

            using var tooLong = await client.PostAsJsonAsync(path,
                new { productId, quantity = 1, reason = "damaged", note = new string('a', 501) });
            Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
        }

        using var missing = await client.PostAsJsonAsync(_removals, new { productId, quantity = 1 });
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
        using var unknown = await client.PostAsJsonAsync(_removals, new { productId, quantity = 1, reason = "invalid" });
        Assert.Equal(HttpStatusCode.BadRequest, unknown.StatusCode);
        Assert.Equal(product.Version, await CheckBalanceAsync(productId, 2));
    }

    [Fact]
    public async Task OnlyOneRemovalCanTakeTheLastUnitAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var product = await AddProductAsync("RACE", 1);
        var body = new { productId = product.Id, quantity = 1, reason = "other", note = "Sample" };
        var results = await Task.WhenAll(client.PostAsJsonAsync(_removals, body), client.PostAsJsonAsync(_removals, body));
        using var first = results[0];
        using var second = results[1];

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], results.Select(item => item.StatusCode).Order());
        await CheckBalanceAsync(product.Id, 0);
    }

    [Fact]
    public async Task MissingProductsReturnNotFoundAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var body = new { productId = int.MaxValue, quantity = 1, reason = "damaged" };
        using var receive = await client.PostAsJsonAsync(_receipts, body);
        using var remove = await client.PostAsJsonAsync(_removals, body);
        using var history = await client.GetAsync(PathOf($"/{int.MaxValue}/movements"));
        Assert.All([receive, remove, history], response => Assert.Equal(HttpStatusCode.NotFound, response.StatusCode));
    }

    [Fact]
    public async Task SearchFindsSkuAndUnaccentedNameIncludingHiddenProductsAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var first = await AddProductAsync("FILTER-A", 0);
        var second = await AddProductAsync("FILTER-B", 1, active: false);
        var page = await client.GetFromJsonAsync<StockListDto>(PathOf("?search=may%20in%20filter&page=2&pageSize=1"));
        Assert.NotNull(page);
        Assert.Equal((2, 2, 1), (page.Total, page.Page, page.PageSize));
        Assert.Equal(new StockItemDto(second.Id, second.Sku, "Máy in FILTER-B", 1, false), Assert.Single(page.Items));

        var sku = await client.GetFromJsonAsync<StockListDto>(PathOf("?search=stk-filter-a"));
        Assert.NotNull(sku);
        Assert.Equal((1, 1, 20), (sku.Total, sku.Page, sku.PageSize));
        Assert.Equal(first.Id, Assert.Single(sku.Items).ProductId);
    }

    [Theory]
    [InlineData("page=0")]
    [InlineData("pageSize=-1")]
    [InlineData("pageSize=101")]
    [InlineData("page=x")]
    public async Task InvalidPaginationReturnsBadRequestAsync(string query)
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        using var list = await client.GetAsync(PathOf($"?{query}"));
        using var history = await client.GetAsync(PathOf($"/1/movements?{query}"));
        Assert.Equal(HttpStatusCode.BadRequest, list.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, history.StatusCode);
    }

    private static Uri PathOf(string suffix) => new($"/api/admin/stock{suffix}", UriKind.Relative);

    private static async Task AssertStockAsync(HttpResponseMessage response, int productId, int stock)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(productId, body.GetProperty("productId").GetInt32());
        Assert.Equal(stock, body.GetProperty("stock").GetInt32());
    }

    private async Task<byte[]> CheckBalanceAsync(int productId, int expected)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = await context.Products.Include(item => item.StockMovements).SingleAsync(item => item.Id == productId);
        Assert.Equal(expected, product.Stock);
        Assert.Equal(product.Stock, product.StockMovements.Sum(item => item.Quantity));
        return product.Version;
    }

    private async Task<Product> AddProductAsync(string key, int stock, bool active = true)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = new Product
        {
            Sku = $"STK-{key}",
            IsActive = active,
            Brand = new Brand { Name = key, Slug = key },
            Category = new Category(),
            Translations =
            {
                new ProductTranslation { Language = Language.Vi, Name = $"Máy in {key}", Slug = key },
                new ProductTranslation { Language = Language.En, Name = $"Printer {key}", Slug = key },
            },
        };
        if (stock > 0)
        {
            product.OpenStock(stock, DateTimeOffset.UtcNow);
        }

        context.Products.Add(product);
        await context.SaveChangesAsync();
        return product;
    }
}
