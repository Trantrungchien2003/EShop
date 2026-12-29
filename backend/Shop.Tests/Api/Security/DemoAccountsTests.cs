using System.Net;
using System.Net.Http.Json;
using Shop.Application.Users;

namespace Shop.Tests.Api.Security;

public class DemoAccountsTests(DemoAccountsFixture fixture) : IClassFixture<DemoAccountsFixture>
{
    private static readonly object _newPassword = new { currentPassword = "wrong password here", newPassword = "another long password" };

    [Fact]
    public async Task ViewOnlyAdministratorSeesEverythingAndChangesNothingAsync()
    {
        using var client = await fixture.CreateSignedInClientAsync(RoleNames.Administrator);

        Assert.Equal(HttpStatusCode.OK, await GetAsync(client, "/api/admin/store"));
        Assert.Equal(HttpStatusCode.OK, await GetAsync(client, "/api/admin/staff"));
        Assert.Equal(HttpStatusCode.Forbidden, await PutAsync(client, "/api/admin/store", new { storeName = "Changed" }));
        Assert.Equal(HttpStatusCode.Forbidden, await PutAsync(client, "/API/Admin/store/", new { storeName = "Changed" }));
        Assert.Equal(HttpStatusCode.Forbidden, await PostAsync(client, "/api/admin/categories", new { }));
        Assert.Equal(HttpStatusCode.Forbidden, await DeleteAsync(client, "/api/admin/brands/1"));
        Assert.Equal(HttpStatusCode.Forbidden, await PutAsync(client, "/api/auth/password", _newPassword));
    }

    [Fact]
    public async Task ViewOnlyAccountCanSignOutAsync()
    {
        using var client = await fixture.CreateSignedInClientAsync(RoleNames.Administrator);

        Assert.Equal(HttpStatusCode.NoContent, await PostAsync(client, "/api/auth/sign-out", new { }));
        Assert.Equal(HttpStatusCode.Unauthorized, await GetAsync(client, "/api/admin/store"));
    }

    [Fact]
    public async Task SharedStaffAccountWorksButKeepsItsPasswordAsync()
    {
        using var client = await fixture.CreateSignedInClientAsync(RoleNames.Sales);

        // Reaches the endpoint, which knows no such order.
        Assert.Equal(HttpStatusCode.NotFound, await PostAsync(client, "/api/admin/orders/999999/notes", new { note = "Test" }));
        Assert.Equal(HttpStatusCode.Forbidden, await PutAsync(client, "/api/auth/password", _newPassword));
    }

    [Fact]
    public async Task OtherStaffAccountsAreNotLimitedAsync()
    {
        using var client = await fixture.CreateSignedInClientAsync(RoleNames.Warehouse);

        Assert.Equal(HttpStatusCode.BadRequest, await PutAsync(client, "/api/auth/password", _newPassword));
    }

    [Fact]
    public async Task SharedCustomerAccountCannotBeChangedOrDeletedAsync()
    {
        using var shared = fixture.CreateHttpsClient();
        using var registered = await CustomerApiFixture.RegisterAsync(shared, DemoAccountsFixture.SharedCustomerEmail);
        Assert.Equal(HttpStatusCode.Created, registered.StatusCode);

        Assert.Equal(HttpStatusCode.OK, await GetAsync(shared, "/api/account/me"));
        Assert.Equal(HttpStatusCode.Forbidden, await PutAsync(shared, "/api/account/password", _newPassword));
        Assert.Equal(HttpStatusCode.Forbidden, await PutAsync(shared, "/api/account/profile", new { fullName = "Changed" }));
        Assert.Equal(
            HttpStatusCode.Forbidden,
            await PostAsync(shared, "/api/account/delete", new { password = CustomerApiFixture.Password }));

        using var other = fixture.CreateHttpsClient();
        using var otherRegistered = await CustomerApiFixture.RegisterAsync(other, CustomerApiFixture.NewEmail());
        Assert.Equal(HttpStatusCode.Created, otherRegistered.StatusCode);
        Assert.Equal(
            HttpStatusCode.NoContent,
            await PostAsync(other, "/api/account/delete", new { password = CustomerApiFixture.Password }));
    }

    private static async Task<HttpStatusCode> GetAsync(HttpClient client, string path)
    {
        using var response = await client.GetAsync(new Uri(path, UriKind.Relative));
        return response.StatusCode;
    }

    private static async Task<HttpStatusCode> PostAsync(HttpClient client, string path, object body)
    {
        using var response = await client.PostAsJsonAsync(path, body);
        return response.StatusCode;
    }

    private static async Task<HttpStatusCode> PutAsync(HttpClient client, string path, object body)
    {
        using var response = await client.PutAsJsonAsync(path, body);
        return response.StatusCode;
    }

    private static async Task<HttpStatusCode> DeleteAsync(HttpClient client, string path)
    {
        using var response = await client.DeleteAsync(new Uri(path, UriKind.Relative));
        return response.StatusCode;
    }
}
