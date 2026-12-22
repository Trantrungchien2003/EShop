using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Customers;
using Shop.Application.Users;
using Shop.Infrastructure;
using Shop.Infrastructure.Users;

namespace Shop.Tests.Api.Controllers;

public class AuthControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _me = new("/api/auth/me", UriKind.Relative);

    private static readonly Uri _signIn = new("/api/auth/sign-in", UriKind.Relative);

    private static readonly Uri _password = new("/api/auth/password", UriKind.Relative);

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

    [Fact]
    public async Task ChangePasswordUpdatesPasswordKeepsCurrentSessionAndEndsOtherSessionsAsync()
    {
        const string Email = "change-password-ok@example.com";
        const string NewPassword = "new-strong-password-2026";
        var originalPassword = await api.Services.SetUpStaffAccountAsync(Email, RoleNames.Sales);

        using var currentSession = api.CreateHttpsClient();
        using var otherSession = api.CreateHttpsClient();
        using (var firstSignIn = await currentSession.PostAsJsonAsync(_signIn, new SignInRequest(Email, originalPassword)))
        {
            Assert.Equal(HttpStatusCode.OK, firstSignIn.StatusCode);
        }

        using (var secondSignIn = await otherSession.PostAsJsonAsync(_signIn, new SignInRequest(Email, originalPassword)))
        {
            Assert.Equal(HttpStatusCode.OK, secondSignIn.StatusCode);
        }

        Assert.Equal(HttpStatusCode.OK, (await currentSession.GetAsync(_me)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await otherSession.GetAsync(_me)).StatusCode);

        using (var change = await currentSession.PutAsJsonAsync(
            _password, new ChangePasswordRequest(originalPassword, NewPassword)))
        {
            Assert.Equal(HttpStatusCode.NoContent, change.StatusCode);
        }

        // The current session keeps working via RefreshSignInAsync, while other sessions end at once.
        Assert.Equal(HttpStatusCode.OK, (await currentSession.GetAsync(_me)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await otherSession.GetAsync(_me)).StatusCode);

        // Old password stops working, new password signs in.
        using var freshClient = api.CreateHttpsClient();
        using (var oldSignIn = await freshClient.PostAsJsonAsync(_signIn, new SignInRequest(Email, originalPassword)))
        {
            Assert.Equal(HttpStatusCode.Unauthorized, oldSignIn.StatusCode);
        }

        using (var newSignIn = await freshClient.PostAsJsonAsync(_signIn, new SignInRequest(Email, NewPassword)))
        {
            Assert.Equal(HttpStatusCode.OK, newSignIn.StatusCode);
        }
    }

    [Fact]
    public async Task ChangePasswordRejectsWrongCurrentWeakAndSamePasswordAsync()
    {
        const string Email = "change-password-errors@example.com";
        var currentPassword = await api.Services.SetUpStaffAccountAsync(Email, RoleNames.Warehouse);

        using var client = api.CreateHttpsClient();
        using (var signIn = await client.PostAsJsonAsync(_signIn, new SignInRequest(Email, currentPassword)))
        {
            Assert.Equal(HttpStatusCode.OK, signIn.StatusCode);
        }

        using (var wrongCurrent = await client.PutAsJsonAsync(
            _password, new ChangePasswordRequest("wrong-current-password", "brand-new-password-123")))
        {
            Assert.Equal(HttpStatusCode.BadRequest, wrongCurrent.StatusCode);
            var errors = await ReadErrorsAsync(wrongCurrent);
            Assert.NotEmpty(errors["currentPassword"]);
        }

        using (var tooShort = await client.PutAsJsonAsync(
            _password, new ChangePasswordRequest(currentPassword, "short-11-ch")))
        {
            Assert.Equal(HttpStatusCode.BadRequest, tooShort.StatusCode);
            var errors = await ReadErrorsAsync(tooShort);
            Assert.Contains("tooShort", errors["newPassword"]);
        }

        using (var samePassword = await client.PutAsJsonAsync(
            _password, new ChangePasswordRequest(currentPassword, currentPassword)))
        {
            Assert.Equal(HttpStatusCode.BadRequest, samePassword.StatusCode);
            var errors = await ReadErrorsAsync(samePassword);
            Assert.NotEmpty(errors["newPassword"]);
        }
    }

    [Fact]
    public async Task ChangePasswordRequiresStaffAndIsRateLimitedAsync()
    {
        using var anonymous = api.CreateHttpsClient();
        using (var anonymousResponse = await anonymous.PutAsJsonAsync(
            _password, new ChangePasswordRequest("current-password", "new-password-1234")))
        {
            Assert.Equal(HttpStatusCode.Unauthorized, anonymousResponse.StatusCode);
        }

        // A customer account cannot sign in here, and its own session does not count as staff.
        const string CustomerEmail = "customer-change-pw@example.com";
        const string CustomerPassword = "customer-password-1234";
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
            var customer = new User { UserName = CustomerEmail, Email = CustomerEmail, EmailConfirmed = true };
            var created = await userManager.CreateAsync(customer, CustomerPassword);
            Assert.True(created.Succeeded);
        }

        using var customerClient = api.CreateHttpsClient();
        using (var customerSignIn = await customerClient.PostAsJsonAsync(
            _signIn, new SignInRequest(CustomerEmail, CustomerPassword)))
        {
            Assert.Equal(HttpStatusCode.Unauthorized, customerSignIn.StatusCode);
        }

        using (var shopSignIn = await customerClient.PostAsJsonAsync(
            new Uri("/api/account/sign-in", UriKind.Relative),
            new CustomerSignInRequest(CustomerEmail, CustomerPassword, RememberMe: false)))
        {
            Assert.Equal(HttpStatusCode.OK, shopSignIn.StatusCode);
        }

        using (var customerResponse = await customerClient.PutAsJsonAsync(
            _password, new ChangePasswordRequest(CustomerPassword, "another-password-1234")))
        {
            Assert.Equal(HttpStatusCode.Unauthorized, customerResponse.StatusCode);
        }

        // Rate limiting enforces the configured per-minute limit.
        await using var limitedApi = api.WithWebHostBuilder(builder =>
            builder.UseSetting("RateLimits:ChangePasswordPerMinute", "2"));
        using var staffClient = limitedApi.CreateClient(new()
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false,
        });
        using (var signIn = await staffClient.PostAsJsonAsync(
            _signIn, new SignInRequest(ApiFixture.EmailFor(RoleNames.Sales), api.PasswordFor(RoleNames.Sales))))
        {
            Assert.Equal(HttpStatusCode.OK, signIn.StatusCode);
        }

        for (var attempt = 0; attempt < 2; attempt++)
        {
            using var attemptResponse = await staffClient.PutAsJsonAsync(
                _password, new ChangePasswordRequest("wrong-password-123", "new-password-1234"));
            Assert.Equal(HttpStatusCode.BadRequest, attemptResponse.StatusCode);
        }

        using var throttled = await staffClient.PutAsJsonAsync(
            _password, new ChangePasswordRequest("wrong-password-123", "new-password-1234"));
        Assert.Equal(HttpStatusCode.TooManyRequests, throttled.StatusCode);
    }

    private static Task<HttpResponseMessage> SignInAsync(HttpClient client, string role, string password) =>
        client.PostAsJsonAsync(_signIn, new SignInRequest(ApiFixture.EmailFor(role), password));

    private static async Task<string> ReadTitleAsync(HttpResponseMessage response)
    {
        var problem = await response.Content.ReadFromJsonAsync<Microsoft.AspNetCore.Mvc.ProblemDetails>();
        return problem!.Title!;
    }

    private static async Task<Dictionary<string, string[]>> ReadErrorsAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.GetProperty("errors").EnumerateObject()
            .ToDictionary(
                property => property.Name,
                property => property.Value.EnumerateArray().Select(item => item.GetString()!).ToArray());
    }
}
