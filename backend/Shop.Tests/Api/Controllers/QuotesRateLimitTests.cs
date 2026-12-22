using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Shop.Application.Quotes;
using Shop.Domain.Common;

namespace Shop.Tests.Api.Controllers;

public class QuotesRateLimitTests(QuotesRateLimitTests.LimitedQuotesFixture api)
    : IClassFixture<QuotesRateLimitTests.LimitedQuotesFixture>
{
    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    [Fact]
    public async Task ThirdQuoteWithinOneMinuteReturnsTooManyRequestsAsync()
    {
        using var client = api.CreateHttpsClient();
        var path = new Uri("/api/quotes/pdf", UriKind.Relative);
        var request = new QuoteRequest(Language.Vi, CurrencyCode.Vnd, []);

        for (var attempt = 0; attempt < 2; attempt++)
        {
            using var counted = await client.PostAsJsonAsync(path, request, _jsonOptions);
            Assert.Equal(HttpStatusCode.BadRequest, counted.StatusCode);
        }

        using var limited = await client.PostAsJsonAsync(path, request, _jsonOptions);
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }

    public sealed class LimitedQuotesFixture : ApiFixture
    {
        protected override int QuotePdfsPerMinute => 2;
    }
}
