using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class QuestionsControllerTests(CustomerApiFixture api) : IClassFixture<CustomerApiFixture>
{
    private static Uri Path(int productId) => new($"/api/products/{productId}/questions", UriKind.Relative);
    private static object Ask(Guid requestId, bool consent = true, string? website = null, string? email = "an@example.org", string question = "Available?") =>
        new { requestId, language = "en", askerName = "Nguyen Van An", email, question, hasConsented = consent, website };

    [Fact]
    public async Task ConsentTrapDuplicateAndVisibilityAsync()
    {
        using var guest = api.CreateHttpsClient();
        var productId = await api.CreateProductAsync();
        var url = Path(productId);
        var id = Guid.NewGuid();
        using var missing = await guest.PostAsJsonAsync(Path(-1), Ask(id));
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
        using var invalid = await guest.PostAsJsonAsync(url, Ask(id, false));
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        Assert.True((await invalid.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").TryGetProperty("hasConsented", out _));
        using var trap = await guest.PostAsJsonAsync(url, Ask(id, website: "spam"));
        Assert.Equal(HttpStatusCode.NoContent, trap.StatusCode);
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var rows = db.ProductQuestions.Where(x => x.ProductId == productId);
        Assert.False(await rows.AnyAsync());
        for (var i = 0; i < 2; i++)
        {
            using var response = await guest.PostAsJsonAsync(url, Ask(id));
            Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);
        }
        Assert.Equal(id, (await rows.SingleAsync()).RequestId);
        await db.Products.Where(x => x.Id == productId).ExecuteUpdateAsync(s => s.SetProperty(x => x.IsActive, false));
        using var hidden = await guest.GetAsync(url);
        Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);
        using var refused = await guest.PostAsJsonAsync(url, Ask(Guid.NewGuid()));
        Assert.Equal(HttpStatusCode.NotFound, refused.StatusCode);
    }

    private static async Task<JsonElement> ChangeAsync(HttpClient client, JsonElement item, string? answer, HttpStatusCode expected = HttpStatusCode.OK)
    {
        var url = new Uri("/api/admin/questions/" + item.GetProperty("id").GetInt32(), UriKind.Relative);
        using var response = await client.PutAsJsonAsync(url, new { action = answer is null ? "reject" : "answer", answer, version = item.GetProperty("version").GetString() });
        Assert.Equal(expected, response.StatusCode);
        return expected == HttpStatusCode.PreconditionFailed ? default : await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    [Fact]
    public async Task SalesModeratesAndOnlyAnswersArePublicAsync()
    {
        using var guest = api.CreateHttpsClient();
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var warehouse = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        var url = Path(await api.CreateProductAsync());
        var marker = Guid.NewGuid().ToString("N");
        for (var i = 0; i < 3; i++)
        {
            using var post = await guest.PostAsJsonAsync(url, Ask(Guid.NewGuid(), email: i == 0 ? "an@example.org" : null, question: marker + i));
            Assert.Equal(HttpStatusCode.Accepted, post.StatusCode);
        }
        var admin = new Uri("/api/admin/questions?search=" + marker, UriKind.Relative);
        using var forbidden = await warehouse.GetAsync(admin);
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);
        using var list = await sales.GetAsync(admin);
        Assert.Equal(HttpStatusCode.OK, list.StatusCode);
        var items = (await list.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("items");
        Assert.Equal(marker + "0", items[0].GetProperty("question").GetString());
        var error = await ChangeAsync(sales, items[0], " ", HttpStatusCode.BadRequest);
        Assert.True(error.GetProperty("errors").TryGetProperty("answer", out _));
        var first = await ChangeAsync(sales, items[0], "First");
        await ChangeAsync(sales, items[0], "Stale", HttpStatusCode.PreconditionFailed);
        var edited = await ChangeAsync(sales, first, "Edited");
        await ChangeAsync(sales, items[1], "Second");
        Assert.Equal(first.GetProperty("id").GetInt32(), Assert.Single(api.Notifications.QuestionAnsweredIds));
        var page = await guest.GetFromJsonAsync<JsonElement>(url);
        var answers = page.GetProperty("items");
        Assert.Equal(2, answers.GetArrayLength());
        Assert.Equal("Second", answers[0].GetProperty("answer").GetString());
        Assert.Equal("Edited", answers[1].GetProperty("answer").GetString());
        Assert.Equal("N. V. An", answers[1].GetProperty("displayName").GetString());
        Assert.Equal(5, answers[1].EnumerateObject().Count());
        foreach (var field in new[] { "email", "askerName", "requestId", "answeredByUserId", "Nguyen Van An", "an@example.org" })
            Assert.DoesNotContain(field, page.GetRawText(), StringComparison.OrdinalIgnoreCase);
        await ChangeAsync(sales, items[2], null);
        await ChangeAsync(sales, edited, null);
        Assert.Equal(1, (await guest.GetFromJsonAsync<JsonElement>(url)).GetProperty("totalCount").GetInt32());
    }
}
