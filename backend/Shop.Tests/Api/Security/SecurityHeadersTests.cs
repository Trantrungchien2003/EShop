namespace Shop.Tests.Api.Security;

public class SecurityHeadersTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Theory]
    [InlineData("/health")]
    [InlineData("/api/categories")]
    [InlineData("/api/admin/products")]
    [InlineData("/api/files/images/missing.webp")]
    public async Task EveryAnswerForbidsFramingAndSniffingAsync(string path)
    {
        using var client = api.CreateHttpsClient();

        using var response = await client.GetAsync(new Uri(path, UriKind.Relative));

        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
        Assert.Equal("DENY", Assert.Single(response.Headers.GetValues("X-Frame-Options")));
        Assert.Contains("frame-ancestors 'none'", Assert.Single(response.Headers.GetValues("Content-Security-Policy")), StringComparison.Ordinal);
    }
}
