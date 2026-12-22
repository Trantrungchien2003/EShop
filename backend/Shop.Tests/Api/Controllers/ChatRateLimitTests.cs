using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Shop.Application.Chats;
using Shop.Domain.Common;

namespace Shop.Tests.Api.Controllers;

public class ChatRateLimitTests(ChatRateLimitTests.LimitedChatFixture api)
    : IClassFixture<ChatRateLimitTests.LimitedChatFixture>
{
    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    [Fact]
    public async Task ThirdMessageWithinOneMinuteReturnsTooManyRequestsAsync()
    {
        using var client = api.CreateHttpsClient();
        var path = new Uri("/api/chat", UriKind.Relative);
        var request = new SendChatMessageRequest(null, Language.Vi, CurrencyCode.Vnd, "Xin chào");

        for (var attempt = 0; attempt < 2; attempt++)
        {
            using var counted = await client.PostAsJsonAsync(path, request, _jsonOptions);
            Assert.Equal(HttpStatusCode.OK, counted.StatusCode);
        }

        using var limited = await client.PostAsJsonAsync(path, request, _jsonOptions);
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }

    public sealed class LimitedChatFixture : ApiFixture
    {
        protected override int ChatMessagesPerMinute => 2;
    }
}
