using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;

namespace Shop.Tests.Api;

/// <summary>
/// Calls every admin endpoint the API maps, so a new controller or action is covered without a new test.
/// Ids point at nothing, so administrators reach the action without changing any data.
/// </summary>
public partial class AdminEndpointAccessTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private const string MissingId = "999999";

    private const string MissingGuid = "00000000-0000-0000-0000-000000000001";

    // Warehouse access is checked separately.
    private static readonly string[] _salesPrefixes =
    [
        "api/admin/questions",
        "api/admin/customers",
        "api/admin/reviews",
        "api/admin/chats",
        "api/admin/orders",
        "api/admin/repairs",
        "api/admin/leads",
        "api/admin/order-products",
        "api/admin/stock/orders",
        "api/admin/serials",
    ];

    [Fact]
    public async Task EveryAdminEndpointRefusesAnonymousCallsAsync()
    {
        using var client = api.CreateHttpsClient();

        var wrong = await CallAllAsync(client, (_, status) => status != HttpStatusCode.Unauthorized);

        Assert.Empty(wrong);
    }

    [Fact]
    public async Task WarehouseStaffReachOnlyStockSerialsAndRepairsAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Warehouse);

        var wrong = await CallAllAsync(client, (route, status) => IsForWarehouse(route)
            ? status is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden or >= HttpStatusCode.InternalServerError
            : status != HttpStatusCode.Forbidden);

        Assert.Empty(wrong);
    }

    [Fact]
    public async Task CustomerCookieCannotReachAdminEndpointsAsync()
    {
        using var client = api.CreateHttpsClient();
        using var registration = await CustomerApiFixture.RegisterAsync(client, CustomerApiFixture.NewEmail());
        registration.EnsureSuccessStatusCode();

        var wrong = await CallAllAsync(client, (_, status) => status != HttpStatusCode.Unauthorized);

        Assert.Empty(wrong);
    }

    [Fact]
    public async Task SalesStaffReachOnlySalesRoutesAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Sales);

        var wrong = await CallAllAsync(client, (route, status) => IsForSales(route)
            ? status is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden or >= HttpStatusCode.InternalServerError
            : status != HttpStatusCode.Forbidden);

        Assert.Empty(wrong);
    }

    [Fact]
    public async Task AdministratorsReachEveryAdminEndpointAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);

        var wrong = await CallAllAsync(client, (_, status) =>
            status is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden or >= HttpStatusCode.InternalServerError);

        Assert.Empty(wrong);
    }

    [Fact]
    public void SalesPrefixesStillExist()
    {
        var routes = AdminRoutes().Select(route => route.Template).ToList();

        Assert.All(_salesPrefixes, prefix => Assert.Contains(routes, route => route.StartsWith(prefix, StringComparison.Ordinal)));
    }

    private static bool IsForWarehouse(string route) =>
        route == "api/admin/repairs" || route.StartsWith("api/admin/repairs/", StringComparison.Ordinal) ||
        route.StartsWith("api/admin/serials/", StringComparison.Ordinal) ||
        route == "api/admin/stock" || route.StartsWith("api/admin/stock/", StringComparison.Ordinal);

    private static bool IsForSales(string route) =>
        _salesPrefixes.Any(prefix => route.StartsWith(prefix, StringComparison.Ordinal));

    private List<(string Method, string Template)> AdminRoutes() =>
        [.. api.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .Select(endpoint => (
                Template: endpoint.RoutePattern.RawText!.TrimStart('/'),
                Methods: endpoint.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? ["GET"]))
            .Where(endpoint => endpoint.Template.StartsWith("api/admin/", StringComparison.OrdinalIgnoreCase)
                // ApiFixture adds these to test the access rules themselves (AccessRuleTests).
                && !endpoint.Template.StartsWith("api/admin/probe/", StringComparison.OrdinalIgnoreCase))
            .SelectMany(endpoint => endpoint.Methods.Select(method => (method, endpoint.Template)))
            .Distinct()];

    /// <summary>Returns the calls whose status <paramref name="isWrong"/> refuses, for a readable failure.</summary>
    private async Task<List<string>> CallAllAsync(HttpClient client, Func<string, HttpStatusCode, bool> isWrong)
    {
        var routes = AdminRoutes();
        Assert.NotEmpty(routes);

        List<string> wrong = [];
        foreach (var (method, template) in routes)
        {
            var path = "/" + RouteParameter().Replace(
                template, parameter => parameter.Value.EndsWith(":guid}", StringComparison.Ordinal) ? MissingGuid : MissingId);
            using var request = new HttpRequestMessage(new HttpMethod(method), new Uri(path, UriKind.Relative));
            if (method is "POST" or "PUT" or "PATCH")
            {
                request.Content = new StringContent("{}", Encoding.UTF8, "application/json");
            }

            using var response = await client.SendAsync(request);
            if (isWrong(template, response.StatusCode))
            {
                wrong.Add($"{method} {path} -> {(int)response.StatusCode}");
            }
        }

        return wrong;
    }

    [GeneratedRegex(@"\{[^}]+\}")]
    private static partial Regex RouteParameter();
}
