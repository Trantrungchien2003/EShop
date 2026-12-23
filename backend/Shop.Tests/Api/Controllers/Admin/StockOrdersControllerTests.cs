using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Orders;
using Shop.Application.Products;
using Shop.Application.Stock;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Domain.Stock;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class StockOrdersControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private HttpClient _admin = null!;
    private HttpClient _sales = null!;
    private HttpClient _warehouse = null!;
    private int _categoryId;
    private int _brandId;

    public async Task InitializeAsync()
    {
        _admin = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        _sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        _warehouse = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var key = Guid.NewGuid().ToString("N");
        var brand = new Brand { Name = key, Slug = key };
        var category = new Category();
        context.AddRange(brand, category);
        await context.SaveChangesAsync();
        _brandId = brand.Id;
        _categoryId = category.Id;
    }

    public Task DisposeAsync()
    {
        _admin.Dispose();
        _sales.Dispose();
        _warehouse.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task PendingQueueAssignmentShippingAndLookupShareOnlyTheRequiredDataAsync()
    {
        var printer = await CreateProductAsync("printer", "A", "B");
        var cable = await CreateProductAsync("cable", "C");
        var plain = await CreateProductAsync("plain");
        var order = await CreateOrderAsync((printer, 2), (cable, 1), (plain, 1));
        var line = order.Items.Single(item => item.ProductId == printer.Id);
        Assert.True(line.TracksSerials);
        Assert.Empty(line.SerialNumbers);
        Assert.DoesNotContain((await PendingAsync()).Items, item => item.OrderId == order.Id);
        using var early = await AssignAsync(order, line.Id, "A");
        await AssertConflictAsync(early, "orderNotConfirmed");

        order = await ChangeStatusAsync(order, "confirmed");
        await CheckInvariantAsync(printer.Id);
        await AssertToggleRejectedAsync(printer.Id);
        await AssertToggleRejectedAsync(plain.Id);
        var cableLine = order.Items.Single(item => item.ProductId == cable.Id);
        using var untracked = await AssignAsync(order, order.Items.Single(item => !item.TracksSerials).Id);
        await AssertInvalidAsync(untracked, "serialNumbers");
        using var wrongItem = await AssignAsync(order, int.MaxValue);
        Assert.Equal(HttpStatusCode.NotFound, wrongItem.StatusCode);
        using var missingVersion = await _sales.PutAsJsonAsync(AssignmentPath(order.Id, line.Id), new { serialNumbers = Array.Empty<string>() });
        await AssertInvalidAsync(missingVersion, "version");
        foreach (var numbers in new string[][] { ["A", "B", "C"], ["A", " a "], ["A!"] })
        {
            using var invalid = await AssignAsync(order, line.Id, numbers);
            await AssertInvalidAsync(invalid, "serialNumbers");
        }

        using var wrongProduct = await AssignAsync(order, line.Id, "C");
        await AssertConflictAsync(wrongProduct, "serialsNotInStock");
        var partial = await SaveAsync(order, line.Id, " a ");
        Assert.Equal(["A"], partial.Items.Single(item => item.Id == line.Id).SerialNumbers);
        await CheckInvariantAsync(printer.Id);
        using var stale = await AssignAsync(order, line.Id, "B");
        Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);

        order = await SaveAsync(partial, cableLine.Id, "C");
        await AssertToggleRejectedAsync(cable.Id);
        var queue = await PendingAsync();
        Assert.Equal((1, 20), (queue.Page, queue.PageSize));
        var pending = Assert.Single(queue.Items, item => item.OrderId == order.Id);
        Assert.Equal(order.Version, pending.Version);
        Assert.Equal(order.Code, pending.Code);
        Assert.Equal(2, pending.Items.Count);
        Assert.Equal(["C"], pending.Items.Single(item => item.ItemId == cableLine.Id).SerialNumbers);
        Assert.Equal(["A"], pending.Items.Single(item => item.ItemId == line.Id).SerialNumbers);

        using var blocked = await _sales.PostAsJsonAsync(StatusPath(order.Id), new { status = "shipping", order.Version });
        var problem = await AssertConflictAsync(blocked, "missingSerials");
        var missing = Assert.Single(problem.GetProperty("items").EnumerateArray());
        Assert.Equal(new MissingSerialsItemDto(line.Id, printer.Sku, line.Name, 2, 1),
            missing.Deserialize<MissingSerialsItemDto>(_json));

        order = await SaveAsync(order, line.Id);
        await CheckInvariantAsync(printer.Id);
        var released = await LookupAsync("a");
        Assert.Equal("inStock", released.GetProperty("status").GetString());
        Assert.Equal(JsonValueKind.Null, released.GetProperty("orderId").ValueKind);
        order = await SaveAsync(order, line.Id, "A");
        order = await SaveAsync(order, line.Id, "A", "b");
        await CheckInvariantAsync(printer.Id);
        var logs = order.History.Where(entry => entry.Kind == OrderLogKind.Serials).ToArray();
        Assert.Equal(5, logs.Length);
        Assert.Contains(printer.Sku, logs[0].Note, StringComparison.Ordinal);
        Assert.Contains("A, B", logs[0].Note, StringComparison.Ordinal);
        Assert.Equal(ApiFixture.EmailFor(RoleNames.Warehouse), logs[0].UserEmail);
        Assert.DoesNotContain((await PendingAsync()).Items, item => item.OrderId == order.Id);
        order = await ChangeStatusAsync(order, "shipping");
        Assert.Equal(OrderStatus.Shipping, order.Status);
        await CheckInvariantAsync(printer.Id);
        var sold = await LookupAsync("%20b%20");
        Assert.Equal("B", sold.GetProperty("serialNumber").GetString());
        Assert.Equal("sold", sold.GetProperty("status").GetString());
        Assert.Equal(order.Id, sold.GetProperty("orderId").GetInt32());
        Assert.Equal(order.Code, sold.GetProperty("orderCode").GetString());
        Assert.Equal(JsonValueKind.Null, sold.GetProperty("warranty").ValueKind);
        Assert.Equal(printer.Id, sold.GetProperty("productId").GetInt32());
        Assert.Equal(printer.Vi.Name, sold.GetProperty("productName").GetString());
    }

    [Fact]
    public async Task OrderLineCanShipWithAll501SerialsAssignedInOneRequestAsync()
    {
        var numbers = Enumerable.Range(1, 501).Select(i => $"BULK-{i:D3}").ToArray();
        var product = await CreateProductAsync("bulk", numbers[..500]);
        using var receipt = await _warehouse.PostAsJsonAsync(new Uri("/api/admin/stock/receipts", UriKind.Relative),
            new ReceiveStockRequest(product.Id, 1, SerialNumbers: numbers[500..]));
        receipt.EnsureSuccessStatusCode();
        using var removal = await _warehouse.PostAsJsonAsync(new Uri("/api/admin/stock/removals", UriKind.Relative),
            new RemoveStockRequest(product.Id, 501, "lost", SerialNumbers: numbers));
        await AssertInvalidAsync(removal, "serialNumbers");
        await CheckInvariantAsync(product.Id);

        var order = await ChangeStatusAsync(await CreateOrderAsync((product, 501)), "confirmed");
        await CheckInvariantAsync(product.Id);
        order = await SaveAsync(order, Assert.Single(order.Items).Id, numbers);
        await CheckInvariantAsync(product.Id);
        order = await ChangeStatusAsync(order, "shipping");
        Assert.Equal(OrderStatus.Shipping, order.Status);
        Assert.Equal(numbers, Assert.Single(order.Items).SerialNumbers);
        await CheckInvariantAsync(product.Id);
    }

    [Fact]
    public async Task ConcurrentOrdersCannotTakeTheSameSerialAndCancellationReleasesItAsync()
    {
        var product = await CreateProductAsync("scanner", "X", "Y");
        var first = await ChangeStatusAsync(await CreateOrderAsync((product, 1)), "confirmed");
        var second = await ChangeStatusAsync(await CreateOrderAsync((product, 1)), "confirmed");
        using var invalidPage = await _sales.GetAsync(new Uri("/api/admin/stock/orders?pageSize=101", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadRequest, invalidPage.StatusCode);
        var page = await _sales.GetFromJsonAsync<StockOrderListDto>(
            new Uri("/api/admin/stock/orders?page=2&pageSize=1", UriKind.Relative));
        Assert.Equal((2, 2, 1), (page!.Total, page.Page, page.PageSize));
        Assert.Equal(second.Id, Assert.Single(page.Items).OrderId);
        using var mismatched = await AssignAsync(first, second.Items[0].Id, "X");
        Assert.Equal(HttpStatusCode.NotFound, mismatched.StatusCode);
        var pending = (await PendingAsync()).Items.Where(order => order.Items.Any(line => line.ProductId == product.Id));
        Assert.Equal([first.Id, second.Id], pending.Select(order => order.OrderId));
        var responses = await Task.WhenAll(
            AssignAsync(first, first.Items[0].Id, "X"),
            _sales.PutAsJsonAsync(AssignmentPath(second.Id, second.Items[0].Id), new AssignSerialsRequest(second.Version, ["x"])));
        using var success = Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
        using var conflict = Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Conflict);
        var body = await AssertConflictAsync(conflict, "serialsNotInStock");
        Assert.Equal(["X"], body.GetProperty("serialNumbers").Deserialize<string[]>()!);
        await CheckInvariantAsync(product.Id);
        var winner = await DetailAsync(responses[0] == success ? first.Id : second.Id);
        var loser = await DetailAsync(responses[0] == success ? second.Id : first.Id);
        Assert.Empty(loser.Items[0].SerialNumbers);
        Assert.DoesNotContain(loser.History, entry => entry.Kind == OrderLogKind.Serials);
        var cancelled = await ChangeStatusAsync(winner, "cancelled");
        Assert.Empty(cancelled.Items[0].SerialNumbers);
        await CheckInvariantAsync(product.Id);
        var released = await LookupAsync("X");
        Assert.Equal("inStock", released.GetProperty("status").GetString());
        Assert.Equal(JsonValueKind.Null, released.GetProperty("orderId").ValueKind);
        await SaveAsync(loser, loser.Items[0].Id, "X");
        await CheckInvariantAsync(product.Id);
    }

    private static Uri AssignmentPath(int id, int itemId) =>
        new($"/api/admin/stock/orders/{id}/items/{itemId}/serials", UriKind.Relative);

    private static Uri StatusPath(int id) => new($"/api/admin/orders/{id}/status", UriKind.Relative);

    private Task<HttpResponseMessage> AssignAsync(AdminOrderDetailDto order, int itemId, params string[] numbers) =>
        _warehouse.PutAsJsonAsync(AssignmentPath(order.Id, itemId), new AssignSerialsRequest(order.Version, numbers));

    private async Task<AdminOrderDetailDto> SaveAsync(AdminOrderDetailDto order, int itemId, params string[] numbers)
    {
        using var response = await AssignAsync(order, itemId, numbers);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = (await response.Content.ReadFromJsonAsync<SerialAssignmentDto>())!;
        Assert.Equal(itemId, result.ItemId);
        Assert.Equal(numbers.Select(Serial.Normalize), result.SerialNumbers);
        Assert.NotEqual(order.Version, result.Version);
        var saved = await DetailAsync(order.Id);
        Assert.Equal(saved.Version, result.Version);
        return saved;
    }

    private async Task<AdminOrderDetailDto> ChangeStatusAsync(AdminOrderDetailDto order, string status)
    {
        using var response = await _sales.PostAsJsonAsync(StatusPath(order.Id),
            new { status, order.Version, shippingFee = 0, note = "Staff only" });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        return await DetailAsync(order.Id);
    }

    private async Task<AdminOrderDetailDto> DetailAsync(int id) =>
        (await _sales.GetFromJsonAsync<AdminOrderDetailDto>(new Uri($"/api/admin/orders/{id}", UriKind.Relative), _json))!;

    private async Task<StockOrderListDto> PendingAsync()
    {
        var json = await _warehouse.GetFromJsonAsync<JsonElement>(new Uri("/api/admin/stock/orders", UriKind.Relative));
        AssertFields(json, "items", "total", "page", "pageSize");
        foreach (var order in json.GetProperty("items").EnumerateArray())
        {
            AssertFields(order, "orderId", "code", "version", "createdAt", "items");
            foreach (var line in order.GetProperty("items").EnumerateArray())
            {
                AssertFields(line, "itemId", "productId", "sku", "name", "quantity", "serialNumbers");
            }
        }

        return json.Deserialize<StockOrderListDto>(_json)!;
    }

    private async Task<JsonElement> LookupAsync(string number)
    {
        var json = await _sales.GetFromJsonAsync<JsonElement>(new Uri($"/api/admin/serials/{number}", UriKind.Relative));
        AssertFields(json, "serialNumber", "productId", "sku", "productName", "status", "orderId", "orderCode", "receivedAt", "warranty");
        return json;
    }

    private static void AssertFields(JsonElement element, params string[] names) =>
        Assert.Equal(names.Order(StringComparer.Ordinal), element.EnumerateObject().Select(field => field.Name).Order(StringComparer.Ordinal));

    private static async Task<JsonElement> AssertConflictAsync(HttpResponseMessage response, string reason)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(reason, body.GetProperty("reason").GetString());
        return body;
    }

    private static async Task AssertInvalidAsync(HttpResponseMessage response, string field)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.NotEmpty(body.GetProperty("errors").GetProperty(field).EnumerateArray());
    }

    private async Task AssertToggleRejectedAsync(int productId)
    {
        var path = new Uri($"/api/admin/products/{productId}", UriKind.Relative);
        var product = (await _admin.GetFromJsonAsync<ProductDto>(path))!;
        Assert.Equal(0, product.Stock);
        using var response = await _admin.PutAsJsonAsync(path, product with { TracksSerials = !product.TracksSerials });
        await AssertInvalidAsync(response, "tracksSerials");
    }

    private async Task<ProductDto> CreateProductAsync(string key, params string[] numbers)
    {
        var request = new SaveProductRequest(key, _categoryId, _brandId, numbers.Length == 0 ? 1 : 0,
            0, false, true, 10000, 1, [], new(key, key, ""), new(key, key, ""), TracksSerials: numbers.Length > 0);
        using var created = await _admin.PostAsJsonAsync(new Uri("/api/admin/products", UriKind.Relative), request);
        created.EnsureSuccessStatusCode();
        var product = (await created.Content.ReadFromJsonAsync<ProductDto>())!;
        if (numbers.Length > 0)
        {
            Assert.True(product.TracksSerials);
            using var receipt = await _warehouse.PostAsJsonAsync(new Uri("/api/admin/stock/receipts", UriKind.Relative),
                new ReceiveStockRequest(product.Id, numbers.Length, SerialNumbers: numbers));
            receipt.EnsureSuccessStatusCode();
            await CheckInvariantAsync(product.Id);
        }

        return product;
    }

    private async Task<AdminOrderDetailDto> CreateOrderAsync(params (ProductDto Product, int Quantity)[] lines)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var now = DateTimeOffset.UtcNow;
        var order = new Order
        {
            RequestId = Guid.NewGuid(),
            Code = OrderCode.Create(now),
            Language = Language.Vi,
            CustomerName = "Private customer",
            Phone = "0912345678",
            Email = "private@example.com",
            CountryCode = "VN",
            Province = "Private province",
            Address = "Private address",
            Note = "Private note",
            CurrencyCode = CurrencyCode.Vnd,
            PaymentMethod = PaymentMethod.BankTransfer,
            CreatedAt = now,
            ConsentAt = now,
        };
        foreach (var (product, quantity) in lines)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                Sku = product.Sku,
                ProductName = product.Vi.Name,
                Quantity = quantity,
                OriginalUnitPrice = 10000,
                UnitPrice = 10000,
            });
        }

        order.RecalculateTotal();
        context.Orders.Add(order);
        await context.SaveChangesAsync();
        return await DetailAsync(order.Id);
    }

    private async Task CheckInvariantAsync(int productId)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var stock = await context.Products.Where(product => product.Id == productId).Select(product => product.Stock).SingleAsync();
        var unassigned = await context.Orders.Where(order => order.Status == OrderStatus.Confirmed)
            .SelectMany(order => order.Items).Where(item => item.ProductId == productId)
            .Select(item => item.Quantity - item.Serials.Count).ToListAsync();
        var inStock = await context.Serials.CountAsync(serial => serial.ProductId == productId && serial.Status == SerialStatus.InStock);
        Assert.Equal(stock + unassigned.Sum(), inStock);
    }
}
