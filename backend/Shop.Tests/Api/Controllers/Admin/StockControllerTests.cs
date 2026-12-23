using System.Data;
using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Stock;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Domain.Stock;
using Shop.Infrastructure.Persistence;
using Shop.Infrastructure.Persistence.Repositories;

namespace Shop.Tests.Api.Controllers.Admin;

public class StockControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _receipts = PathOf("/receipts");

    private static readonly Uri _removals = PathOf("/removals");

    [Fact]
    public async Task WarehouseCanSetAndClearLowStockLevelWithoutChangingStockAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var product = await AddProductAsync("LEVEL", 0);
        var path = PathOf($"/{product.Id}/low-stock-level");
        foreach (var lowStockLevel in new int?[] { 0, Product.MaxStock, null })
        {
            using var response = await client.PutAsJsonAsync(path, new { lowStockLevel });
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var body = await response.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal(product.Id, body.GetProperty("productId").GetInt32());
            Assert.Equal(lowStockLevel, body.GetProperty("lowStockLevel").Deserialize<int?>());

            var history = await client.GetFromJsonAsync<JsonElement>(PathOf($"/{product.Id}/movements"));
            Assert.Equal(lowStockLevel, history.GetProperty("product").GetProperty("lowStockLevel").Deserialize<int?>());
            Assert.Equal(0, history.GetProperty("total").GetInt32());
            var list = await client.GetFromJsonAsync<JsonElement>(PathOf("?search=stk-level"));
            var item = Assert.Single(list.GetProperty("items").EnumerateArray());
            Assert.Equal(lowStockLevel, item.GetProperty("lowStockLevel").Deserialize<int?>());
            Assert.Equal(lowStockLevel.HasValue, item.GetProperty("isLowStock").GetBoolean());
        }
    }

    [Fact]
    public async Task OutOfRangeLowStockLevelsReturnFieldErrorsAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var product = await AddProductAsync("BADLEVEL", 1);
        foreach (var lowStockLevel in new[] { -1, Product.MaxStock + 1 })
        {
            using var response = await client.PutAsJsonAsync(PathOf($"/{product.Id}/low-stock-level"), new { lowStockLevel });
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            var body = await response.Content.ReadFromJsonAsync<JsonElement>();
            Assert.NotEmpty(body.GetProperty("errors").GetProperty("lowStockLevel").EnumerateArray());
        }

        Assert.Equal(product.Version, await CheckBalanceAsync(product.Id, 1));
    }

    [Fact]
    public async Task LowStockFilterOrdersActiveProductsByDeficitThenSkuBeforePagingAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var equal = await AddProductAsync("ALERT-A", 2, lowStockLevel: 2);
        var first = await AddProductAsync("ALERT-B", 4, lowStockLevel: 8);
        var second = await AddProductAsync("ALERT-C", 1, lowStockLevel: 5);
        await AddProductAsync("ALERT-D", 0, active: false, lowStockLevel: 10);
        await AddProductAsync("ALERT-E", 0);
        await AddProductAsync("ALERT-F", 3, lowStockLevel: 2);
        await AddProductAsync("UNRELATED", 0, lowStockLevel: 12);

        var all = await client.GetFromJsonAsync<StockListDto>(PathOf("?search=stk-alert&lowStock=false"));
        Assert.Equal([true, true, true, false, false, false], all!.Items.Select(item => item.IsLowStock));
        Assert.Equal([2, 8, 5, 10, null, 2], all.Items.Select(item => item.LowStockLevel));

        const string Filter = "?search=stk-alert&lowStock=true&pageSize=2";
        var page = await client.GetFromJsonAsync<StockListDto>(PathOf(Filter));
        Assert.Equal(3, page!.Total);
        Assert.Equal([first.Id, second.Id], page.Items.Select(item => item.ProductId));
        Assert.All(page.Items, item => Assert.True(item.IsLowStock));
        var next = await client.GetFromJsonAsync<StockListDto>(PathOf(Filter + "&page=2"));
        Assert.Equal(equal.Id, Assert.Single(next!.Items).ProductId);
    }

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
        using var level = await client.PutAsJsonAsync(PathOf($"/{int.MaxValue}/low-stock-level"), new { lowStockLevel = 3 });
        Assert.All([receive, remove, history, level], response => Assert.Equal(HttpStatusCode.NotFound, response.StatusCode));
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

    [Fact]
    public async Task SerialValidationIsAtomicAndHistoryKeepsBothMovementLinksAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var product = await AddProductAsync("TRACK", 0, tracksSerials: true);
        var other = await AddProductAsync("OTHER", 0, tracksSerials: true);
        var plain = await AddProductAsync("PLAIN", 1);
        var productId = product.Id;
        foreach (var path in new[] { _receipts, _removals })
        {
            foreach (var serialNumbers in new string[]?[] { null, ["A"], ["A", " a "], ["A", "-B"], ["A", null!] })
            {
                using var invalid = await client.PostAsJsonAsync(path, new { productId, quantity = 2, reason = "lost", serialNumbers });
                await AssertInvalidSerialsAsync(invalid);
            }

            using var untracked = await client.PostAsJsonAsync(path,
                new RemoveStockRequest(plain.Id, 1, "lost", SerialNumbers: ["X"]));
            await AssertInvalidSerialsAsync(untracked);
        }

        using var receipt = await client.PostAsJsonAsync(_receipts,
            new ReceiveStockRequest(productId, 3, SerialNumbers: [" c ", " a/1 ", "b"]));
        await AssertStockAsync(receipt, productId, 3);
        var list = await client.GetFromJsonAsync<StockListDto>(PathOf("?search=stk-track"));
        Assert.True(Assert.Single(list!.Items).TracksSerials);
        using var removal = await client.PostAsJsonAsync(_removals,
            new RemoveStockRequest(productId, 1, "lost", SerialNumbers: [" b "]));
        await AssertStockAsync(removal, productId, 2);
        using var repeated = await client.PostAsJsonAsync(_removals,
            new RemoveStockRequest(productId, 2, "lost", SerialNumbers: ["C", "b"]));
        await AssertConflictAsync(repeated, "serialsNotInStock", "B");
        using var taken = await client.PostAsJsonAsync(_receipts,
            new ReceiveStockRequest(other.Id, 3, SerialNumbers: ["a/1", " B ", "NEW"]));
        await AssertConflictAsync(taken, "serialsTaken", "A/1", "B");
        await CheckBalanceAsync(other.Id, 0);

        using var shortage = await client.PostAsJsonAsync(_removals,
            new RemoveStockRequest(productId, 3, "lost", SerialNumbers: ["A/1", "B", "C"]));
        Assert.Equal(HttpStatusCode.Conflict, shortage.StatusCode);
        Assert.Equal("notEnoughStock", (await shortage.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("reason").GetString());

        var history = await client.GetFromJsonAsync<JsonElement>(PathOf($"/{productId}/movements"));
        Assert.True(history.GetProperty("product").GetProperty("tracksSerials").GetBoolean());
        Assert.Equal(["A/1", "C"], history.GetProperty("inStockSerials").Deserialize<string[]>()!);
        var items = history.GetProperty("items");
        Assert.Equal(2, items.GetArrayLength());
        Assert.Equal(["B"], items[0].GetProperty("serialNumbers").Deserialize<string[]>()!);
        Assert.Equal(["A/1", "B", "C"], items[1].GetProperty("serialNumbers").Deserialize<string[]>()!);
        await CheckBalanceAsync(productId, 2);
        var lookup = await client.GetFromJsonAsync<JsonElement>(new Uri("/api/admin/serials/%20a%2F1%20", UriKind.Relative));
        Assert.Equal("inStock", lookup.GetProperty("status").GetString());
        Assert.Null(lookup.GetProperty("orderCode").GetString());
        var removed = await client.GetFromJsonAsync<JsonElement>(new Uri("/api/admin/serials/b", UriKind.Relative));
        Assert.Equal("removed", removed.GetProperty("status").GetString());
        using var missing = await client.GetAsync(new Uri("/api/admin/serials/NEW", UriKind.Relative));
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task HistoryReadsStockMovementsAndSerialsInOneRepeatableReadTransactionAsync()
    {
        var product = await AddProductAsync("CONSISTENT", 0, tracksSerials: true);
        await using var scope = api.Services.CreateAsyncScope();
        var options = scope.ServiceProvider.GetRequiredService<DbContextOptions<ShopDbContext>>();
        List<DbTransaction> transactions = [];
        var builder = new DbContextOptionsBuilder<ShopDbContext>(options)
            .LogTo((id, _) => id == RelationalEventId.CommandExecuting, data =>
            {
                var transaction = ((CommandEventData)data).Command.Transaction;
                Assert.NotNull(transaction);
                Assert.Equal(IsolationLevel.RepeatableRead, transaction.IsolationLevel);
                transactions.Add(transaction);
            });
        await using var context = new ShopDbContext(builder.Options);

        var history = await new StockRepository(context).GetHistoryAsync(product.Id, new(), CancellationToken.None);

        Assert.NotNull(history);
        Assert.Single(transactions.Distinct());
        Assert.Null(context.Database.CurrentTransaction);
    }

    [Fact]
    public async Task ConcurrentReceiptsCannotShareASerialAcrossProductsAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var left = await AddProductAsync("LEFT", 0, tracksSerials: true);
        var right = await AddProductAsync("RIGHT", 0, tracksSerials: true);
        var responses = await Task.WhenAll(new[] { left, right }.Select(product => client.PostAsJsonAsync(_receipts,
            new ReceiveStockRequest(product.Id, 2, SerialNumbers: ["shared", product.Sku]))));
        using var success = Assert.Single(responses, response => response.IsSuccessStatusCode);
        using var failure = Assert.Single(responses, response => !response.IsSuccessStatusCode);
        await AssertConflictAsync(failure, "serialsTaken", "SHARED");

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var winner = (await success.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("productId").GetInt32();
        foreach (var product in new[] { left, right })
        {
            var expected = product.Id == winner ? 2 : 0;
            await CheckBalanceAsync(product.Id, expected);
            Assert.Equal(expected, await context.Serials.CountAsync(serial =>
                serial.ProductId == product.Id && serial.Status == SerialStatus.InStock));
        }
    }

    private static async Task AssertInvalidSerialsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.NotEmpty(json.GetProperty("errors").GetProperty("serialNumbers").EnumerateArray());
    }

    private static async Task AssertConflictAsync(HttpResponseMessage response, string reason, params string[] expected)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(reason, json.GetProperty("reason").GetString());
        Assert.Equal(expected, json.GetProperty("serialNumbers").Deserialize<string[]>()!);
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

    private async Task<Product> AddProductAsync(
        string key, int stock, bool active = true, bool tracksSerials = false, int? lowStockLevel = null)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = new Product
        {
            Sku = $"STK-{key}",
            LowStockLevel = lowStockLevel,
            IsActive = active,
            TracksSerials = tracksSerials,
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
