using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Shop.Tests.Api.Controllers;

public class WarrantyRateLimitTests
{
    private static readonly Uri _lookup = new("/api/warranty/lookup", UriKind.Relative);

    [Fact]
    public async Task BothFieldsAreRequiredAndMalformedNumbersAreNotFoundAsync()
    {
        await using var factory = CreateFactory();
        using var client = factory.CreateClient();
        using var noNumber = await client.PostAsJsonAsync(_lookup, new { language = "vi" });
        using var noLanguage = await client.PostAsJsonAsync(_lookup, new { serialNumber = "A" });
        using var invalidLanguage = await client.PostAsJsonAsync(_lookup, new { serialNumber = "A", language = "fr" });
        Assert.Equal(HttpStatusCode.BadRequest, noNumber.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, noLanguage.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, invalidLanguage.StatusCode);
        foreach (var serialNumber in new[] { "  ", "A!", new string('A', 101) })
        {
            using var response = await client.PostAsJsonAsync(_lookup, new { serialNumber, language = "vi" });
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }
    }

    [Fact]
    public async Task InvalidSerialsAlsoCountTowardsThePerAddressLimitAsync()
    {
        await using var factory = CreateFactory("2");
        using var client = factory.CreateClient();
        var request = new { serialNumber = "INVALID!", language = "vi" };
        using var first = await client.PostAsJsonAsync(_lookup, request);
        using var second = await client.PostAsJsonAsync(_lookup, request);
        using var limited = await client.PostAsJsonAsync(_lookup, request);
        Assert.Equal(HttpStatusCode.NotFound, first.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, second.StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }

    private static WebApplicationFactory<Program> CreateFactory(string limit = "10") =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "false");
            builder.UseSetting("ConnectionStrings:ShopDatabase", "Server=localhost;Database=Unused");
            builder.UseSetting("RateLimits:WarrantyLookupsPerMinute", limit);
        });
}
