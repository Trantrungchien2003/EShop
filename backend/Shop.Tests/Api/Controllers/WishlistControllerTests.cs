using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Customers;
using Shop.Application.Products;
using Shop.Application.Wishlists;
using Shop.Domain.Products;
using Shop.Domain.Wishlists;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class WishlistControllerTests(CustomerApiFixture api) : IClassFixture<CustomerApiFixture>
{
    private static readonly Uri _wishlist = new("/api/account/wishlist", UriKind.Relative);

    private static readonly Uri _ids = new("/api/account/wishlist/ids", UriKind.Relative);

    [Fact]
    public async Task GuestsCannotReadOrChangeAWishlistAsync()
    {
        using var guest = api.CreateHttpsClient();

        using var list = await guest.GetAsync(_wishlist);
        using var ids = await guest.GetAsync(_ids);
        using var add = await guest.PutAsync(ItemPath(1), null);
        using var remove = await guest.DeleteAsync(ItemPath(1));

        Assert.Equal(HttpStatusCode.Unauthorized, list.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, ids.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, add.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, remove.StatusCode);
    }

    [Fact]
    public async Task AddingAndRemovingAreIdempotentAndNewestItemsComeFirstAsync()
    {
        using var customer = await api.CreateSignedInCustomerAsync();
        var first = await api.CreateProductAsync();
        var second = await api.CreateProductAsync();

        await Task.WhenAll(AddAsync(customer, first), AddAsync(customer, first));
        await AddAsync(customer, second);
        await AddAsync(customer, first);

        Assert.Equal([second, first], await ReadIdsAsync(customer));
        var cards = await ReadCardsAsync(customer);
        Assert.Equal([second, first], cards.Select(card => card.Id));
        Assert.StartsWith("Sản phẩm tài khoản ", cards[0].Name, StringComparison.Ordinal);
        var english = await customer.GetStringAsync(new Uri("/api/account/wishlist?language=en", UriKind.Relative));
        Assert.DoesNotContain("\"stock\":", english, StringComparison.OrdinalIgnoreCase);
        var translated = JsonSerializer.Deserialize<ProductCardDto[]>(english, JsonSerializerOptions.Web)!;
        Assert.Equal([second, first], translated.Select(card => card.Id));
        Assert.StartsWith("Account product ", translated[0].Name, StringComparison.Ordinal);

        using var removed = await customer.DeleteAsync(ItemPath(second));
        using var repeated = await customer.DeleteAsync(ItemPath(second));
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, repeated.StatusCode);
        Assert.Equal([first], await ReadIdsAsync(customer));
        Assert.Equal(first, Assert.Single(await ReadCardsAsync(customer)).Id);
    }

    [Fact]
    public async Task HiddenProductsStayInIdsOnlyAndCannotBeAddedAsync()
    {
        using var customer = await api.CreateSignedInCustomerAsync();
        using var other = await api.CreateSignedInCustomerAsync();
        var id = await api.CreateProductAsync();
        await AddAsync(customer, id);

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        await context.Products.Where(product => product.Id == id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(product => product.IsActive, false));

        using var hidden = await other.PutAsync(ItemPath(id), null);
        using var unknown = await other.PutAsync(ItemPath(int.MaxValue), null);
        Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.Empty(await ReadIdsAsync(other));
        Assert.Empty(await ReadCardsAsync(customer));
        Assert.Equal([id], await ReadIdsAsync(customer));
        using var removed = await customer.DeleteAsync(ItemPath(id));
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Empty(await ReadIdsAsync(customer));
    }

    [Fact]
    public async Task CustomersOnlySeeAndChangeTheirOwnItemsAsync()
    {
        using var customer = await api.CreateSignedInCustomerAsync();
        using var other = await api.CreateSignedInCustomerAsync();
        var first = await api.CreateProductAsync();
        var second = await api.CreateProductAsync();

        await AddAsync(customer, first);
        await AddAsync(other, second);
        using var removed = await other.DeleteAsync(ItemPath(first));

        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Equal([first], await ReadIdsAsync(customer));
        Assert.Equal([second], await ReadIdsAsync(other));
        Assert.Equal(first, Assert.Single(await ReadCardsAsync(customer)).Id);
        Assert.Equal(second, Assert.Single(await ReadCardsAsync(other)).Id);
    }

    [Fact]
    public async Task OnlyOneNewProductCanTakeTheLastPlaceAsync()
    {
        using var customer = await api.CreateSignedInCustomerAsync();
        var first = await api.CreateProductAsync();
        var second = await api.CreateProductAsync();
        var third = await api.CreateProductAsync();
        await AddAsync(customer, first);
        await FillToNinetyNineAsync(first);

        var results = await Task.WhenAll(
            customer.PutAsync(ItemPath(second), null),
            customer.PutAsync(ItemPath(third), null));
        using var added = Assert.Single(results, response => response.StatusCode == HttpStatusCode.NoContent);
        using var full = Assert.Single(results, response => response.StatusCode == HttpStatusCode.Conflict);
        using var problem = JsonDocument.Parse(await full.Content.ReadAsStringAsync());
        Assert.Equal("wishlistFull", problem.RootElement.GetProperty("reason").GetString());
        await AddAsync(customer, first);
        Assert.Equal(WishlistService.MaxItems, (await ReadIdsAsync(customer)).Length);
    }

    [Fact]
    public async Task DeletingAProductRemovesItFromEveryWishlistAsync()
    {
        using var customer = await api.CreateSignedInCustomerAsync();
        using var other = await api.CreateSignedInCustomerAsync();
        var id = await api.CreateProductAsync();
        await AddAsync(customer, id);
        await AddAsync(other, id);

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        // Products are only hidden in the shop; stock history blocks a delete, so clear it first.
        await context.StockMovements.Where(movement => movement.ProductId == id).ExecuteDeleteAsync();
        await context.Products.Where(product => product.Id == id).ExecuteDeleteAsync();

        Assert.Empty(await ReadIdsAsync(customer));
        Assert.Empty(await ReadIdsAsync(other));
    }

    [Fact]
    public async Task AddingAfterAccountDeletionReturnsUnauthorizedAsync()
    {
        using var customer = api.CreateHttpsClient();
        var email = CustomerApiFixture.NewEmail();
        using var registration = await CustomerApiFixture.RegisterAsync(customer, email);
        Assert.Equal(HttpStatusCode.Created, registration.StatusCode);
        var productId = await api.CreateProductAsync();
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var user = context.Users.Where(user => user.Email == email);
        var userId = await user.Select(user => user.Id).SingleAsync();
        Assert.Equal(1, await user.ExecuteDeleteAsync());

        using var response = await customer.PutAsync(ItemPath(productId), null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        // Cookie validation can reject the request first. Also cover deletion after authentication.
        var wishlist = scope.ServiceProvider.GetRequiredService<WishlistService>();
        Assert.Equal(WishlistAddResult.CustomerNotFound, await wishlist.AddAsync(userId, productId, CancellationToken.None));
        Assert.False(await context.WishlistItems.AnyAsync(item => item.UserId == userId));
    }

    [Fact]
    public async Task DeletingAnAccountRemovesItsWishlistAsync()
    {
        using var customer = await api.CreateSignedInCustomerAsync();
        var id = await api.CreateProductAsync();
        await AddAsync(customer, id);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var items = context.WishlistItems.Where(item => item.ProductId == id);
        Assert.True(await items.AnyAsync());

        using var response = await customer.PostAsJsonAsync(
            new Uri("/api/account/delete", UriKind.Relative), new DeleteCustomerAccountRequest(CustomerApiFixture.Password));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.False(await items.AnyAsync());
    }

    private static Uri ItemPath(int id) => new($"/api/account/wishlist/{id}", UriKind.Relative);

    private static async Task AddAsync(HttpClient customer, int id)
    {
        using var response = await customer.PutAsync(ItemPath(id), null);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    private static async Task<int[]> ReadIdsAsync(HttpClient customer) =>
        (await customer.GetFromJsonAsync<int[]>(_ids))!;

    private static async Task<ProductCardDto[]> ReadCardsAsync(HttpClient customer) =>
        (await customer.GetFromJsonAsync<ProductCardDto[]>(_wishlist))!;

    private async Task FillToNinetyNineAsync(int first)
    {
        // Hidden products still count. Batch the setup instead of making 98 more requests.
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var item = await context.WishlistItems.Include(row => row.Product).SingleAsync(row => row.ProductId == first);
        var products = Enumerable.Range(1, 98).Select(number => new Product
        {
            Sku = $"HIDDEN-{first}-{number}",
            BrandId = item.Product!.BrandId,
            CategoryId = item.Product.CategoryId,
            IsActive = false,
        }).ToList();
        context.Products.AddRange(products);
        await context.SaveChangesAsync();
        context.WishlistItems.AddRange(
            products.Select(product => new WishlistItem(item.UserId, product.Id, item.CreatedAt)));
        await context.SaveChangesAsync();
    }
}
