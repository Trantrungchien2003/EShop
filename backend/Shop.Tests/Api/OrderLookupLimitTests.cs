using System.Net;
using System.Net.Http.Json;
using Shop.Application.Orders;

namespace Shop.Tests.Api;

public class OrderLookupLimitTests(OrderLookupLimitFixture api) : IClassFixture<OrderLookupLimitFixture>
{
    private static readonly Uri _lookupPath = new("/api/orders/lookup", UriKind.Relative);

    [Fact]
    public async Task TooManyOrderLookupsFromOneAddressAreRejectedAsync()
    {
        using var client = api.CreateHttpsClient();
        var statuses = new List<HttpStatusCode>();
        for (var attempt = 0; attempt < 4; attempt++)
        {
            using var response = await client.PostAsJsonAsync(
                _lookupPath, new LookUpOrderRequest($"ES2612212345{attempt}", "0912345678"));
            statuses.Add(response.StatusCode);
        }

        Assert.Equal(
            [HttpStatusCode.NotFound, HttpStatusCode.NotFound, HttpStatusCode.NotFound, HttpStatusCode.TooManyRequests],
            statuses);
    }
}
