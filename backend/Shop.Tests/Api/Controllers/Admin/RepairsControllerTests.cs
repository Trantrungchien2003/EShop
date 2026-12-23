using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class RepairsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task SearchByCodePhoneNameAndSerialAndFilterNewestFirstAsync()
    {
        using var staff = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var first = await SubmitAsync("Đỗ Hồng Thắm", "PK-SEARCH-1", "0988999000");
        var second = await SubmitAsync("Đỗ Hồng Thắm", "PK-SEARCH-2", "0988999000");
        foreach (var search in new[] { "do%20hong%20tham", "%2B84%20988%20999%20000", "pk-search" })
        {
            var page = await SearchAsync(staff, $"search={search}&pageSize=1");
            Assert.Equal(2, page.GetProperty("total").GetInt32());
            Assert.Equal(1, page.GetProperty("page").GetInt32());
            Assert.Equal(1, page.GetProperty("pageSize").GetInt32());
            var row = Assert.Single(page.GetProperty("items").EnumerateArray());
            Assert.Equal(second, row.GetProperty("id").GetInt32());
            Assert.Equal("Đỗ Hồng Thắm", row.GetProperty("customerName").GetString());
            Assert.Equal("PK-SEARCH-2", row.GetProperty("serialNumber").GetString());
            Assert.Equal("0988999000", row.GetProperty("phone").GetString());
            Assert.Equal("received", row.GetProperty("status").GetString());
            Assert.Equal(JsonValueKind.Null, row.GetProperty("isUnderWarranty").ValueKind);
        }

        var next = await SearchAsync(staff, "search=PK-SEARCH&pageSize=1&page=2");
        var older = next.GetProperty("items")[0];
        Assert.Equal(first, older.GetProperty("id").GetInt32());
        var byCode = await SearchAsync(staff, $"search={older.GetProperty("code").GetString()}");
        Assert.Equal(first, Assert.Single(byCode.GetProperty("items").EnumerateArray()).GetProperty("id").GetInt32());
        var detail = await DetailAsync(staff, first);
        using var change = await ChangeAsync(staff, first, "checking", Version(detail));
        Assert.Equal(HttpStatusCode.NoContent, change.StatusCode);
        var filtered = await SearchAsync(staff, "search=PK-SEARCH&status=checking");
        Assert.Equal(1, filtered.GetProperty("total").GetInt32());
        Assert.Equal(first, filtered.GetProperty("items")[0].GetProperty("id").GetInt32());
    }

    [Fact]
    public async Task WorkflowRequiresFreshVersionAndLogsOnlyAcceptedChangesWithTheActorAsync()
    {
        using var staff = await api.CreateSignedInClientAsync(RoleNames.Sales);
        var id = await SubmitAsync();
        var detail = await DetailAsync(staff, id);
        var original = Version(detail);
        using var skipped = await ChangeAsync(staff, id, "repairing", original);
        await AssertInvalidAsync(skipped, "status");

        string[] steps = ["checking", "repairing", "ready", "returned"];
        foreach (var status in steps)
        {
            Assert.Equal([status, "rejected", "cancelled"], Allowed(detail));
            var version = Version(detail);
            using var changed = await ChangeAsync(staff, id, status, version, "  Done  ");
            Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);
            detail = await DetailAsync(staff, id);
            Assert.NotEqual(version, Version(detail));
            Assert.Equal(status, detail.GetProperty("status").GetString());
        }

        Assert.Empty(Allowed(detail));
        using var stale = await ChangeAsync(staff, id, "checking", original);
        Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
        using var closed = await ChangeAsync(staff, id, "cancelled", Version(detail), "Late");
        await AssertInvalidAsync(closed, "status");

        var history = (await DetailAsync(staff, id)).GetProperty("history").EnumerateArray().ToArray();
        Assert.Equal(["received", .. steps], history.Select(log => log.GetProperty("status").GetString()));
        Assert.Equal(JsonValueKind.Null, history[0].GetProperty("userEmail").ValueKind);
        Assert.Equal(JsonValueKind.Null, history[0].GetProperty("note").ValueKind);
        Assert.All(history.Skip(1), log =>
        {
            Assert.Equal("Done", log.GetProperty("note").GetString());
            Assert.Equal(ApiFixture.EmailFor(RoleNames.Sales), log.GetProperty("userEmail").GetString());
            Assert.True(log.GetProperty("createdAt").TryGetDateTimeOffset(out _));
        });
    }

    [Theory]
    [InlineData("rejected")]
    [InlineData("cancelled")]
    public async Task EarlyClosureNeedsANoteAndIsFinalAsync(string status)
    {
        using var staff = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var id = await SubmitAsync();
        var version = Version(await DetailAsync(staff, id));
        using var invalid = await ChangeAsync(staff, id, status, version, " ");
        await AssertInvalidAsync(invalid, "note");
        using var change = await ChangeAsync(staff, id, status, version, "Reason");
        Assert.Equal(HttpStatusCode.NoContent, change.StatusCode);
        var detail = await DetailAsync(staff, id);
        Assert.Empty(Allowed(detail));
        Assert.Equal(status, detail.GetProperty("status").GetString());
        var history = detail.GetProperty("history");
        Assert.Equal(2, history.GetArrayLength());
        Assert.Equal("Reason", history[1].GetProperty("note").GetString());
        Assert.Equal(ApiFixture.EmailFor(RoleNames.Warehouse), history[1].GetProperty("userEmail").GetString());
        using var reopen = await ChangeAsync(staff, id, "checking", Version(detail));
        await AssertInvalidAsync(reopen, "status");
    }

    [Fact]
    public async Task StaffNotesCanBeReplacedAndClearedWithoutAddingStatusHistoryAsync()
    {
        using var staff = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var id = await SubmitAsync();
        var path = new Uri($"/api/admin/repairs/{id}/note", UriKind.Relative);
        var version = Version(await DetailAsync(staff, id));
        using var invalid = await staff.PutAsJsonAsync(path, new { version, staffNote = new string('n', 2001) });
        await AssertInvalidAsync(invalid, "staffNote");
        using var saved = await staff.PutAsJsonAsync(path, new { version, staffNote = "  Private  " });
        Assert.Equal(HttpStatusCode.NoContent, saved.StatusCode);
        var detail = await DetailAsync(staff, id);
        Assert.Equal("Private", detail.GetProperty("staffNote").GetString());
        Assert.NotEqual(version, Version(detail));
        using var stale = await staff.PutAsJsonAsync(path, new { version, staffNote = "Old" });
        Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
        using var cleared = await staff.PutAsJsonAsync(path, new { version = Version(detail), staffNote = "" });
        Assert.Equal(HttpStatusCode.NoContent, cleared.StatusCode);
        detail = await DetailAsync(staff, id);
        Assert.Equal(JsonValueKind.Null, detail.GetProperty("staffNote").ValueKind);
        Assert.Single(detail.GetProperty("history").EnumerateArray());
    }

    [Fact]
    public async Task UnknownTicketsReturnNotFoundAsync()
    {
        using var staff = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var get = await staff.GetAsync(new Uri("/api/admin/repairs/0", UriKind.Relative));
        using var status = await ChangeAsync(staff, 0, "checking", "AQ==");
        using var note = await staff.PutAsJsonAsync(new Uri("/api/admin/repairs/0/note", UriKind.Relative),
            new { staffNote = "Absent", version = "AQ==" });
        Assert.Equal(HttpStatusCode.NotFound, get.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, status.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, note.StatusCode);
    }

    private async Task<int> SubmitAsync(string customerName = "Customer", string serialNumber = "UNKNOWN", string phone = "0912345678")
    {
        using var guest = api.CreateHttpsClient();
        var requestId = Guid.NewGuid();
        using var response = await guest.PostAsJsonAsync(new Uri("/api/repairs", UriKind.Relative), new
        {
            requestId,
            customerName,
            phone,
            serialNumber,
            language = "vi",
            problem = "Broken",
            hasConsented = true,
        });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        await using var scope = api.Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<ShopDbContext>().RepairTickets
            .Where(ticket => ticket.RequestId == requestId).Select(ticket => ticket.Id).SingleAsync();
    }

    private static Task<JsonElement> SearchAsync(HttpClient staff, string query) =>
        staff.GetFromJsonAsync<JsonElement>(new Uri($"/api/admin/repairs?{query}", UriKind.Relative));

    private static Task<JsonElement> DetailAsync(HttpClient staff, int id) =>
        staff.GetFromJsonAsync<JsonElement>(new Uri($"/api/admin/repairs/{id}", UriKind.Relative));

    private static Task<HttpResponseMessage> ChangeAsync(HttpClient staff, int id, string status, string version, string? note = null) =>
        staff.PostAsJsonAsync(new Uri($"/api/admin/repairs/{id}/status", UriKind.Relative), new { status, version, note });

    private static string Version(JsonElement detail) => detail.GetProperty("version").GetString()!;

    private static IEnumerable<string?> Allowed(JsonElement detail) =>
        detail.GetProperty("allowedStatuses").EnumerateArray().Select(item => item.GetString());

    private static async Task AssertInvalidAsync(HttpResponseMessage response, string field)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(body.GetProperty("errors").TryGetProperty(field, out _));
    }
}
