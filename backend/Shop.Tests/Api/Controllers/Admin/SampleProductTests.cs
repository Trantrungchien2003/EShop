using System.Net;
using System.Net.Http.Json;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Infrastructure;

namespace Shop.Tests.Api.Controllers.Admin;

public class SampleProductTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    /// <summary>Otherwise a developer could not save a sample product after changing one field.</summary>
    [Fact]
    public async Task EverySampleProductFollowsTheRulesAsync()
    {
        var count = await api.Services.SeedSampleDataAsync();
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var list = await client.GetFromJsonAsync<PagedResult<ProductSummaryDto>>(
            new Uri("/api/admin/products?pageSize=100", UriKind.Relative));
        Assert.Equal(count, list!.Items.Count);

        foreach (var item in list.Items)
        {
            Assert.NotNull(item.ImageUrl);
            var path = new Uri($"/api/admin/products/{item.Id}", UriKind.Relative);

            // The product has every field of the request, with the same names.
            using var response = await client.PutAsJsonAsync(path, await client.GetFromJsonAsync<ProductDto>(path));

            Assert.True(
                response.StatusCode == HttpStatusCode.OK,
                $"{item.Sku}: {await response.Content.ReadAsStringAsync()}");
        }
    }
}
