using System.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;

namespace Shop.Tests.Api;

public class AccessRuleTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Theory]
    [InlineData("/api/admin/probe/staff")]
    [InlineData("/api/admin/probe/sales")]
    [InlineData("/api/admin/probe/forgotten")]
    [InlineData("/api/admin/does-not-exist")]
    [InlineData("/api/auth/me")]
    [InlineData("/api/account/orders")]
    [InlineData("/api/account/orders/DH0001")]
    public async Task CallsWithoutSignInAreRejectedAsync(string path)
    {
        using var client = api.CreateHttpsClient();

        using var response = await client.GetAsync(new Uri(path, UriKind.Relative));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Null(response.Headers.Location);
    }

    [Theory]
    [InlineData(RoleNames.Administrator, "staff", true)]
    [InlineData(RoleNames.Administrator, "sales", true)]
    [InlineData(RoleNames.Administrator, "warehouse", true)]
    [InlineData(RoleNames.Administrator, "forgotten", true)]
    [InlineData(RoleNames.Sales, "staff", true)]
    [InlineData(RoleNames.Sales, "sales", true)]
    [InlineData(RoleNames.Sales, "warehouse", false)]
    [InlineData(RoleNames.Sales, "forgotten", false)]
    [InlineData(RoleNames.Warehouse, "staff", true)]
    [InlineData(RoleNames.Warehouse, "sales", false)]
    [InlineData(RoleNames.Warehouse, "warehouse", true)]
    [InlineData(RoleNames.Warehouse, "forgotten", false)]
    public async Task OnlyTheRightRolesAreAllowedAsync(string role, string endpoint, bool isAllowed)
    {
        using var client = await api.CreateSignedInClientAsync(role);

        using var response = await client.GetAsync(new Uri($"/api/admin/probe/{endpoint}", UriKind.Relative));

        Assert.Equal(isAllowed ? HttpStatusCode.NoContent : HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public void NoAdminEndpointAllowsAnonymousCalls()
    {
        var admin = api.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .Where(endpoint => endpoint.RoutePattern.RawText!.TrimStart('/')
                .StartsWith("api/admin", StringComparison.OrdinalIgnoreCase))
            .ToList();

        Assert.NotEmpty(admin);
        Assert.DoesNotContain(admin, endpoint => endpoint.Metadata.GetMetadata<IAllowAnonymous>() is not null);
    }
}
