using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Application.Users;
using Shop.Domain.Chats;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class CustomersControllerTests(CustomerApiFixture api) : IClassFixture<CustomerApiFixture>
{
    private static Uri Path(string suffix) => new("/api/admin/customers" + suffix, UriKind.Relative);
    private static async Task<IReadOnlyList<CustomerContactDto>> SearchAsync(HttpClient client, string term) =>
        (await client.GetFromJsonAsync<PagedResult<CustomerContactDto>>(Path("?search=" + Uri.EscapeDataString(term))))!.Items;

    [Fact]
    public async Task SearchGroupsContactsAndProfilesIncludeAccountOrdersAndHandedOffChatsAsync()
    {
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var customer = api.CreateHttpsClient();
        var phone = "0912345678";
        var email = "profile63@example.org";
        using var registered = await CustomerApiFixture.RegisterAsync(customer, email, "+84 912 345 678");
        registered.EnsureSuccessStatusCode();
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var account = await db.Users.SingleAsync(u => u.Email == email);
        var now = DateTimeOffset.UtcNow;
        var chat = new ChatSession { Id = Guid.NewGuid(), Language = Language.Vi, Currency = CurrencyCode.Vnd, CreatedAt = now, UpdatedAt = now, HandoffReason = ChatHandoffReason.Quote };
        db.ChatSessions.Add(chat);
        await db.SaveChangesAsync();
        db.Leads.AddRange(new Lead { RequestId = Guid.NewGuid(), Name = "Newest", Phone = phone, Email = email, CountryCode = "VN", Language = Language.Vi, CreatedAt = now, ConsentAt = now, Source = LeadSource.Chat, ChatSessionId = chat.Id },
        new Lead { RequestId = Guid.NewGuid(), Name = "ByEmail", Email = "only63@example.org", CountryCode = "VN", Language = Language.Vi, CreatedAt = now, ConsentAt = now, Source = LeadSource.QuoteForm });
        Order MakeOrder(string code, string number, string address, int? userId) => new()
        {
            RequestId = Guid.NewGuid(),
            Code = code,
            Phone = number,
            Email = address,
            UserId = userId,
            Language = Language.Vi,
            CustomerName = code,
            CountryCode = "VN",
            Province = "HCM",
            Address = "123",
            CurrencyCode = CurrencyCode.Vnd,
            PaymentMethod = PaymentMethod.CashOnDelivery,
            ConsentAt = now,
            CreatedAt = now.AddDays(-1)
        };
        db.Orders.AddRange(MakeOrder("ByName63", phone, email, null), MakeOrder("Second63", "0987654321", "other63@example.org", account.Id));
        await db.SaveChangesAsync();

        var result = Assert.Single(await SearchAsync(sales, " ByName63 "));
        Assert.Equal(phone, result.Phone);
        Assert.Null(result.Email);
        Assert.True(result.HasAccount);
        Assert.Equal(1, result.OrderCount);
        Assert.Equal(1, result.LeadCount);
        Assert.Contains("Newest", result.Names);
        Assert.Equal(now, result.LastActivityAt);
        using var scheduled = await sales.PostAsJsonAsync(Path("/notes"), new
        {
            phone = "+84 912 345 678",
            text = "Recall",
            followUpOn = VietnamTime.Today(api.Services.GetRequiredService<TimeProvider>()).AddDays(-3)
        });
        Assert.Equal(HttpStatusCode.Created, scheduled.StatusCode);
        var reminder = (await scheduled.Content.ReadFromJsonAsync<CustomerNoteDto>())!;
        Assert.Equal(phone, reminder.Phone);
        var followUps = await sales.GetFromJsonAsync<CustomerFollowUpDto[]>(Path("/follow-ups?due=today"));
        Assert.Contains(followUps!, n => n.Id == reminder.Id && n.Name == "Newest");
        using var removed = await sales.DeleteAsync(Path("/notes/" + reminder.Id));
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Equal("only63@example.org", Assert.Single(await SearchAsync(sales, "ByEmail")).Email);
        foreach (var term in new[] { "0912 345 678", "+84 912 345 678", "PROFILE63@" })
        {
            var both = await SearchAsync(sales, term);
            Assert.Equal(2, both.Count);
            Assert.Contains(both, c => c.Email == email && c.HasAccount && c.OrderCount == 1 && c.LeadCount == 1);
            Assert.Contains(both, c => c.Phone == phone && c.HasAccount);
        }
        var staff = ApiFixture.EmailFor(RoleNames.Sales);
        Assert.Empty(await SearchAsync(sales, staff));
        using var missing = await sales.GetAsync(Path("/profile?email=" + staff));
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
        foreach (var key in new[] { "phone=%2B84%20912%20345%20678", "email=PROFILE63@example.org" })
        {
            var profile = await sales.GetFromJsonAsync<JsonElement>(Path("/profile?" + key));
            Assert.Equal(email, profile.GetProperty("account").GetProperty("email").GetString());
            Assert.Equal(2, profile.GetProperty("orders").GetArrayLength());
            Assert.Single(profile.GetProperty("leads").EnumerateArray());
            var summary = Assert.Single(profile.GetProperty("chats").EnumerateArray());
            Assert.Equal(chat.Number, summary.GetProperty("number").GetInt32());
            Assert.DoesNotContain(chat.Id.ToString(), profile.GetRawText(), StringComparison.OrdinalIgnoreCase);
            Assert.Contains(profile.GetProperty("relatedPhones").EnumerateArray(), p => p.GetString() == "0987654321");
            Assert.Contains(profile.GetProperty("relatedEmails").EnumerateArray(), p => p.GetString() == "other63@example.org");
        }
    }

    [Theory]
    [InlineData("")]
    [InlineData("?search=%20a%20")]
    [InlineData("?search=ab&pageSize=51")]
    [InlineData("?search=ab&page=0")]
    [InlineData("/profile")]
    [InlineData("/profile?phone=123")]
    [InlineData("/profile?email=bad")]
    [InlineData("/profile?phone=0912345678&email=a@example.org")]
    [InlineData("/follow-ups?due=all")]
    public async Task RejectsInvalidQueriesAsync(string suffix)
    {
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var response = await sales.GetAsync(Path(suffix));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        if (suffix.Length == 0 || suffix.Contains("%20", StringComparison.Ordinal))
            Assert.True((await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").TryGetProperty("search", out _));
    }

    [Fact]
    public async Task NotesRequireOneContactAndTextAsync()
    {
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        foreach (var body in new object[] { new { text = "abc" }, new { phone = "0912345678", email = "a@example.org", text = "abc" }, new { phone = "bad", text = "abc" }, new { email = "a@example.org", text = " " }, new { email = "a@example.org", text = new string('a', 2001) } })
        {
            using var response = await sales.PostAsJsonAsync(Path("/notes"), body);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }
    }

    [Fact]
    public async Task NotesUseVersionsAndVietnamDueDatesAsync()
    {
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var admin = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var today = VietnamTime.Today(api.Services.GetRequiredService<TimeProvider>());
        async Task<CustomerNoteDto> AddAsync(int days)
        {
            using var created = await sales.PostAsJsonAsync(Path("/notes"), new { email = " Call63@Example.org ", text = " Call ", followUpOn = today.AddDays(days) });
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            return (await created.Content.ReadFromJsonAsync<CustomerNoteDto>())!;
        }
        var overdue = await AddAsync(-2);
        var due = await AddAsync(0);
        var tomorrow = await AddAsync(1);
        var last = await AddAsync(7);
        await AddAsync(8);
        var note = await AddAsync(-1);
        Assert.Equal("call63@example.org", note.Email);
        Assert.Equal("Call", note.Text);
        var path = Path("/notes/" + note.Id);
        using var invalid = await admin.PutAsJsonAsync(path, new { text = "Done", done = true, note.Version });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        var update = new { text = "Done", done = true, note.FollowUpOn, note.Version };
        using var saved = await admin.PutAsJsonAsync(path, update);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        var done = (await saved.Content.ReadFromJsonAsync<CustomerNoteDto>())!;
        Assert.NotNull(done.FollowUpDoneAt);
        using var stale = await sales.PutAsJsonAsync(path, update);
        Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
        var current = (await sales.GetFromJsonAsync<CustomerFollowUpDto[]>(Path("/follow-ups")))!;
        Assert.Equal([overdue.Id, due.Id], current.Select(n => n.Id));
        Assert.True(current[0].IsOverdue);
        Assert.False(current[1].IsOverdue);
        var upcoming = (await sales.GetFromJsonAsync<CustomerFollowUpDto[]>(Path("/follow-ups?due=upcoming")))!;
        Assert.Equal([tomorrow.Id, last.Id], upcoming.Select(n => n.Id));
        using var moved = await sales.PutAsJsonAsync(path, new { text = "Later", done = true, followUpOn = today, done.Version });
        Assert.Null((await moved.Content.ReadFromJsonAsync<CustomerNoteDto>())!.FollowUpDoneAt);
        var profile = await sales.GetFromJsonAsync<JsonElement>(Path("/profile?email=call63@example.org"));
        Assert.Equal(note.Id, profile.GetProperty("notes")[0].GetProperty("id").GetInt32());
        using var deleted = await admin.DeleteAsync(path);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        using var missing = await sales.DeleteAsync(path);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }
}
