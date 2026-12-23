using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Shop.Application.Users;

namespace Shop.Tests.Api.Controllers.Admin;

public class DiscountCodesControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _path = new("/api/admin/discount-codes", UriKind.Relative);

    [Fact]
    public async Task OnlyAdministratorsCanManageUnusedCodesWithCurrentVersionAsync()
    {
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var forbidden = await sales.GetAsync(_path);
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);

        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var now = DateTimeOffset.UtcNow;
        var body = new { code = " save_5 ", kind = "amount", amountUsd = 5m, startAt = now.AddHours(-1), endAt = now.AddHours(1), isActive = true, version = (string?)null };
        using var created = await client.PostAsJsonAsync(_path, body);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var path = created.Headers.Location!;
        var detail = await client.GetFromJsonAsync<JsonElement>(path);
        Assert.Equal("SAVE_5", detail.GetProperty("code").GetString());
        var page = await client.GetFromJsonAsync<JsonElement>(new Uri("/api/admin/discount-codes?search=SAVE&status=running", UriKind.Relative));
        Assert.Equal(1, page.GetProperty("total").GetInt32());
        Assert.Equal(20, page.GetProperty("pageSize").GetInt32());
        using var duplicate = await client.PostAsJsonAsync(_path, body with { code = "SAVE_5" });
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        Assert.Equal("code", (await duplicate.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("fields")[0].GetString());

        var update = body with { version = detail.GetProperty("version").GetString(), amountUsd = 6m };
        using var saved = await client.PutAsJsonAsync(path, update);
        Assert.Equal(HttpStatusCode.NoContent, saved.StatusCode);
        using var stale = await client.PutAsJsonAsync(path, update);
        Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
        using var deleted = await client.DeleteAsync(path);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
    }

    [Fact]
    public async Task InvalidFieldsAreReportedTogetherAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var now = DateTimeOffset.UtcNow;
        using var response = await client.PostAsJsonAsync(_path, new
        {
            code = "a!",
            kind = "amount",
            percent = 1,
            amountVnd = 1.5m,
            amountUsd = 1.001m,
            minOrderUsd = -1,
            minOrderVnd = -1,
            startAt = now,
            endAt = now,
            maxUses = 0,
            note = new string('x', 501)
        });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        foreach (var field in new[] { "code", "percent", "amountVnd", "amountUsd", "minOrderUsd", "minOrderVnd", "endAt", "maxUses", "note" })
            Assert.True(errors.TryGetProperty(field, out _), field);
    }
}
