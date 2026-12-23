using System.Net;
using System.Net.Http.Json;

namespace Shop.Tests.Api.Controllers;

public class ReviewsRateLimitTests(ReviewsRateLimitTests.LimitedFixture api) : IClassFixture<ReviewsRateLimitTests.LimitedFixture>
{
    [Fact]
    public async Task LimitsSubmissionAsync()
    {
        using var client = await api.CreateSignedInCustomerAsync();
        var url = new Uri("/api/account/reviews", UriKind.Relative);
        var body = new { productId = 1, rating = 5 };
        using var first = await client.PostAsJsonAsync(url, body);
        Assert.Equal(HttpStatusCode.Conflict, first.StatusCode);
        using var second = await client.PostAsJsonAsync(url, body);
        Assert.Equal(HttpStatusCode.TooManyRequests, second.StatusCode);
    }

    public sealed class LimitedFixture : CustomerApiFixture
    {
        protected override int ReviewsPerMinute => 1;
    }
}
