using System.Net;
using System.Net.Http.Json;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Infrastructure;

namespace Shop.Tests.Api.Controllers;

public class ProductsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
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

    [Theory]
    [InlineData("")]
    [InlineData("language=fr")]
    [InlineData("language=vi&page=0")]
    [InlineData("language=vi&pageSize=101")]
    public async Task InvalidQueriesAreRejectedAsync(string query)
    {
        using var response = await _customer.GetAsync(new Uri($"/api/products?{query}", UriKind.Relative));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private async Task<PagedResult<ProductCardDto>> ListAsync(string language) =>
        (await _customer.GetFromJsonAsync<PagedResult<ProductCardDto>>(
            new Uri($"/api/products?language={language}&pageSize=100", UriKind.Relative)))!;

    private async Task<ProductDto> ReadSampleAsync()
    {
        var id = (await ListAsync("vi")).Items[0].Id;
        return (await _administrator.GetFromJsonAsync<ProductDto>(
            new Uri($"/api/admin/products/{id}", UriKind.Relative)))!;
    }
}
