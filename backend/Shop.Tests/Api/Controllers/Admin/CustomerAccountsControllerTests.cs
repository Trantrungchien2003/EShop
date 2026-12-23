using System.Net;
using System.Net.Http.Json;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Application.Users;
using Shop.Domain.Common;
using static Shop.Tests.Api.CustomerApiFixture;

namespace Shop.Tests.Api.Controllers.Admin;

public class CustomerAccountsControllerTests(CustomerApiFixture api) : IClassFixture<CustomerApiFixture>
{
    private static Uri Accounts(string suffix = "") => new("/api/admin/customer-accounts" + suffix, UriKind.Relative);

    private static async Task<CustomerAccountRow[]> SearchAsync(HttpClient client, string term, string status = "")
    {
        var url = Accounts($"?search={Uri.EscapeDataString(term)}&status={status}");
        var page = await client.GetFromJsonAsync<PagedResult<CustomerAccountRow>>(url);
        Assert.Equal(20, page!.PageSize);
        return [.. page.Items];
    }

    [Fact]
    public async Task OnlyAdministratorsCanManageRolelessUsersAsync()
    {
        using var admin = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        Assert.Equal(HttpStatusCode.Forbidden, (await sales.GetAsync(Accounts())).StatusCode);
        var staff = await admin.GetFromJsonAsync<StaffAccountDto[]>(new Uri("/api/admin/staff", UriKind.Relative));
        var id = Assert.Single(staff!, s => s.IsCurrentUser).Id;
        Assert.Empty(await SearchAsync(admin, ApiFixture.EmailFor(RoleNames.Administrator)));
        var list = await SearchAsync(admin, "");
        Assert.DoesNotContain(list, row => staff!.Any(member => member.Id == row.Id));
        var path = Accounts($"/{id}");
        Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync(path)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.PutAsJsonAsync(path, new EditCustomerRequest("Test", null, "stamp"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.PostAsync(Accounts($"/{id}/lock"), null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.PostAsync(Accounts($"/{id}/unlock"), null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.PostAsJsonAsync(Accounts($"/{id}/reset-link"), new { language = "vi" })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.DeleteAsync(path)).StatusCode);
    }

    [Fact]
    public async Task TemporaryLockoutIsListedAndCanBeClearedAsync()
    {
        using var admin = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var buyer = api.CreateHttpsClient();
        var email = NewEmail();
        using var registered = await RegisterAsync(buyer, email);
        registered.EnsureSuccessStatusCode();
        using var visitor = api.CreateHttpsClient();
        var signIn = new Uri("/api/account/sign-in", UriKind.Relative);
        for (var attempt = 0; attempt < 5; attempt++)
        {
            using var bad = await visitor.PostAsJsonAsync(signIn, new CustomerSignInRequest(email, "wrong password", false));
            Assert.Equal(HttpStatusCode.Unauthorized, bad.StatusCode);
        }
        var row = Assert.Single(await SearchAsync(admin, email, "locked"));
        Assert.True(row.IsLocked);
        Assert.Empty(await SearchAsync(admin, email, "active"));
        Assert.Equal(HttpStatusCode.NoContent, (await admin.PostAsync(Accounts($"/{row.Id}/unlock"), null)).StatusCode);
        using var login = await visitor.PostAsJsonAsync(signIn, new CustomerSignInRequest(email, Password, false));
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
    }

    [Fact]
    public async Task EditingAndSendingResetLinkPreserveSessionButLockingEndsItAsync()
    {
        using var admin = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var buyer = api.CreateHttpsClient();
        var email = NewEmail();
        using var registered = await RegisterAsync(buyer, email);
        registered.EnsureSuccessStatusCode();
        var row = Assert.Single(await SearchAsync(admin, email, "active"));
        var path = Accounts($"/{row.Id}");
        var detail = await admin.GetFromJsonAsync<CustomerAccountDetail>(path);
        var request = new EditCustomerRequest(" Fresh Name ", "+84 987 654 321", detail!.ConcurrencyStamp);
        using var saved = await admin.PutAsJsonAsync(path, request);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        var updated = await saved.Content.ReadFromJsonAsync<CustomerAccountDetail>();
        Assert.Equal("0987654321", updated!.Phone);
        Assert.Equal("Fresh Name", updated.FullName);
        Assert.Equal(email, updated.Email);
        Assert.NotEqual(detail.ConcurrencyStamp, updated.ConcurrencyStamp);
        Assert.Equal(HttpStatusCode.PreconditionFailed, (await admin.PutAsJsonAsync(path, request)).StatusCode);
        foreach (var term in new[] { "Fresh", "0987", "+84 987 654 321" })
            Assert.Equal(row.Id, Assert.Single(await SearchAsync(admin, term)).Id);

        using var link = await admin.PostAsJsonAsync(Accounts($"/{row.Id}/reset-link"), new { language = "en" });
        Assert.Equal(HttpStatusCode.NoContent, link.StatusCode);
        Assert.Contains((email, Language.En), api.Notifications.PasswordResets);
        var me = new Uri("/api/account/me", UriKind.Relative);
        Assert.Equal(HttpStatusCode.OK, (await buyer.GetAsync(me)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await admin.PostAsync(Accounts($"/{row.Id}/lock"), null)).StatusCode);
        Assert.True(Assert.Single(await SearchAsync(admin, email, "locked")).IsLocked);
        Assert.Equal(HttpStatusCode.NoContent, (await buyer.GetAsync(me)).StatusCode);
        var signIn = new Uri("/api/account/sign-in", UriKind.Relative);
        var credentials = new CustomerSignInRequest(email, Password, false);
        Assert.Equal(HttpStatusCode.Unauthorized, (await buyer.PostAsJsonAsync(signIn, credentials)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await admin.PostAsync(Accounts($"/{row.Id}/unlock"), null)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await buyer.PostAsJsonAsync(signIn, credentials)).StatusCode);
    }
}
