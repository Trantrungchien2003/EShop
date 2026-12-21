using System.Net;
using System.Net.Http.Json;
using Shop.Application.Users;

namespace Shop.Tests.Api;

public class SignInLimitTests(SignInLimitFixture api) : IClassFixture<SignInLimitFixture>
{
    [Fact]
    public async Task TooManySignInsFromOneAddressAreRejectedAsync()
    {
        using var client = api.CreateHttpsClient();
        var statuses = new List<HttpStatusCode>();
        for (var attempt = 0; attempt < 4; attempt++)
        {
            // A different account each time, so the account lockout does not apply.
            using var response = await client.PostAsJsonAsync(
                "/api/auth/sign-in", new SignInRequest($"user{attempt}@example.com", "wrong password"));
            statuses.Add(response.StatusCode);
        }

        Assert.Equal(
            [HttpStatusCode.Unauthorized, HttpStatusCode.Unauthorized, HttpStatusCode.Unauthorized, HttpStatusCode.TooManyRequests],
            statuses);
    }
}
