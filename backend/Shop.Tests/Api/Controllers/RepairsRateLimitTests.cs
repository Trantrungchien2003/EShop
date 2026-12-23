using System.Net;
using System.Net.Http.Json;

namespace Shop.Tests.Api.Controllers;

public class RepairsRateLimitTests(RepairsRateLimitTests.LimitedFixture api)
    : IClassFixture<RepairsRateLimitTests.LimitedFixture>
{
    [Theory]
    [InlineData("/api/repairs", 5)]
    [InlineData("/api/repairs/lookup", 2)]
    public async Task EachAddressHasSeparateLimitsForSubmissionAndTrackingAsync(string path, int limit)
    {
        using var client = api.CreateHttpsClient();
        var url = new Uri(path, UriKind.Relative);
        for (var attempt = 0; attempt < limit; attempt++)
        {
            using var response = await client.PostAsJsonAsync(url, new { });
            Assert.NotEqual(HttpStatusCode.TooManyRequests, response.StatusCode);
        }

        using var limited = await client.PostAsJsonAsync(url, new { });
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }

    public sealed class LimitedFixture : ApiFixture
    {
        protected override int RepairsPerMinute => 5;
        protected override int LookupsPerMinute => 2;
    }
}
