using System.Net;
using System.Net.Http.Json;

namespace Shop.Tests.Api.Controllers;

public class QuestionsRateLimitTests(QuestionsRateLimitTests.LimitedFixture api) : IClassFixture<QuestionsRateLimitTests.LimitedFixture>
{
    [Fact]
    public async Task LimitsSubmissionAsync()
    {
        using var client = api.CreateHttpsClient();
        var url = new Uri("/api/products/1/questions", UriKind.Relative);
        var body = new { website = "bot" };
        using var first = await client.PostAsJsonAsync(url, body);
        Assert.Equal(HttpStatusCode.NoContent, first.StatusCode);
        using var second = await client.PostAsJsonAsync(url, body);
        Assert.Equal(HttpStatusCode.TooManyRequests, second.StatusCode);
    }

    public sealed class LimitedFixture : CustomerApiFixture
    {
        protected override int QuestionsPerMinute => 1;
    }
}
