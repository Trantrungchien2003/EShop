using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;
using Shop.Infrastructure;
using Shop.Infrastructure.Users;

namespace Shop.Tests.Api.Controllers;

public class AuthControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _me = new("/api/auth/me", UriKind.Relative);

    [Fact]
    public async Task SignInReturnsTheUserAndAProtectedCookieAsync()
    {
        using var client = api.CreateHttpsClient();

        using var response = await SignInAsync(client, RoleNames.Sales, api.PasswordFor(RoleNames.Sales));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var user = await response.Content.ReadFromJsonAsync<CurrentUserDto>();
        Assert.Equal(ApiFixture.EmailFor(RoleNames.Sales), user!.Email);
        Assert.Equal([RoleNames.Sales], user.Roles);
        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"));
        Assert.Contains("; secure", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("; httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("; samesite=lax", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("expires", cookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task SignOutEndsTheSessionAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Sales);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(_me)).StatusCode);

        using var response = await client.PostAsync(new Uri("/api/auth/sign-out", UriKind.Relative), null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(_me)).StatusCode);
    }

    [Fact]
    public async Task WrongPasswordAndUnknownEmailGetTheSameAnswerAsync()
    {
        using var client = api.CreateHttpsClient();

        using var wrongPassword = await SignInAsync(client, RoleNames.Administrator, "wrong password");
        using var unknownEmail = await SignInAsync(client, "nobody", "wrong password");

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);
        Assert.Equal(await ReadTitleAsync(wrongPassword), await ReadTitleAsync(unknownEmail));
    }

    [Fact]
    public async Task AccountLocksAfterFiveWrongPasswordsAsync()
    {
        const string Email = "locked@example.com";
        var password = await api.Services.SetUpStaffAccountAsync(Email, RoleNames.Sales);
        using var client = api.CreateHttpsClient();
        for (var attempt = 0; attempt < 5; attempt++)
        {
            using var wrong = await client.PostAsJsonAsync("/api/auth/sign-in", new SignInRequest(Email, "wrong password"));
            Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        }

        using var locked = await client.PostAsJsonAsync("/api/auth/sign-in", new SignInRequest(Email, password));
        Assert.Equal(HttpStatusCode.Unauthorized, locked.StatusCode);

        // Setting the account up again unlocks it.
        var newPassword = await api.Services.SetUpStaffAccountAsync(Email, RoleNames.Sales);
        using var unlocked = await client.PostAsJsonAsync("/api/auth/sign-in", new SignInRequest(Email, newPassword));
        Assert.Equal(HttpStatusCode.OK, unlocked.StatusCode);
    }

    [Fact]
    public async Task ResettingThePasswordEndsOldSessionsAsync()
    {
        const string Email = "reset@example.com";
        var password = await api.Services.SetUpStaffAccountAsync(Email, RoleNames.Sales);
        await using var strictApi = api.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.Configure<SecurityStampValidatorOptions>(options => options.ValidationInterval = TimeSpan.Zero)));
        using var client = strictApi.CreateClient(new() { BaseAddress = new Uri("https://localhost") });
        using var signIn = await client.PostAsJsonAsync("/api/auth/sign-in", new SignInRequest(Email, password));
        Assert.Equal(HttpStatusCode.OK, signIn.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(_me)).StatusCode);

        await api.Services.SetUpStaffAccountAsync(Email, RoleNames.Sales);

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(_me)).StatusCode);
    }

    [Theory]
    [InlineData("", "password")]
    [InlineData("not an email", "password")]
    [InlineData("sales@example.com", "")]
    public async Task InvalidRequestIsRejectedAsync(string email, string password)
    {
        using var client = api.CreateHttpsClient();

        using var response = await client.PostAsJsonAsync("/api/auth/sign-in", new SignInRequest(email, password));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task FormPostFromAnotherSiteIsRejectedAsync()
    {
        using var client = api.CreateHttpsClient();
        using var form = new FormUrlEncodedContent([new("email", "sales@example.com"), new("password", "x")]);

        using var response = await client.PostAsync(new Uri("/api/auth/sign-in", UriKind.Relative), form);

        Assert.Equal(HttpStatusCode.UnsupportedMediaType, response.StatusCode);
    }

    [Fact]
    public async Task PasswordIsStoredAsAHashAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();

        var user = await users.FindByEmailAsync(ApiFixture.EmailFor(RoleNames.Sales));

        Assert.NotNull(user!.PasswordHash);
        Assert.DoesNotContain(api.PasswordFor(RoleNames.Sales), user.PasswordHash, StringComparison.Ordinal);
    }

    [Fact]
    public async Task UnknownRoleIsRejectedAsync()
    {
        await Assert.ThrowsAsync<ArgumentException>(
            () => api.Services.SetUpStaffAccountAsync("someone@example.com", "Owner"));
    }

    private static Task<HttpResponseMessage> SignInAsync(HttpClient client, string role, string password) =>
        client.PostAsJsonAsync("/api/auth/sign-in", new SignInRequest(ApiFixture.EmailFor(role), password));

    private static async Task<string> ReadTitleAsync(HttpResponseMessage response)
    {
        var problem = await response.Content.ReadFromJsonAsync<Microsoft.AspNetCore.Mvc.ProblemDetails>();
        return problem!.Title!;
    }
}
