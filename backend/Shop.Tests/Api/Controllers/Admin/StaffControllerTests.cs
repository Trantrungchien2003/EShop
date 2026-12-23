using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;
using Shop.Infrastructure.Users;

namespace Shop.Tests.Api.Controllers.Admin;

public class StaffControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _staffPath = new("/api/admin/staff", UriKind.Relative);

    private static readonly Uri _signInPath = new("/api/auth/sign-in", UriKind.Relative);

    private static readonly Uri _mePath = new("/api/auth/me", UriKind.Relative);

    private HttpClient _anonymous = null!;

    private HttpClient _administrator = null!;

    private HttpClient _sales = null!;

    private HttpClient _warehouse = null!;

    public async Task InitializeAsync()
    {
        _anonymous = api.CreateHttpsClient();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        _sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        _warehouse = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
    }

    public Task DisposeAsync()
    {
        _anonymous.Dispose();
        _administrator.Dispose();
        _sales.Dispose();
        _warehouse.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task AccessRulesDenyAnonymousAndNonAdministratorsOnEveryStaffEndpointAsync()
    {
        await AssertDeniedAsync(_anonymous, HttpStatusCode.Unauthorized);
        await AssertDeniedAsync(_sales, HttpStatusCode.Forbidden);
        await AssertDeniedAsync(_warehouse, HttpStatusCode.Forbidden);

        static async Task AssertDeniedAsync(HttpClient client, HttpStatusCode expected)
        {
            using var list = await client.GetAsync(_staffPath);
            using var create = await client.PostAsJsonAsync(
                _staffPath, new CreateStaffAccountRequest("denied@example.com", RoleNames.Sales));
            using var changeRole = await client.PutAsJsonAsync(
                ActionPath(1, "role"), new ChangeStaffRoleRequest(RoleNames.Warehouse));
            using var lockAccount = await client.PostAsync(ActionPath(1, "lock"), null);
            using var unlockAccount = await client.PostAsync(ActionPath(1, "unlock"), null);
            using var resetPassword = await client.PostAsync(ActionPath(1, "reset-password"), null);

            Assert.All(
                [list, create, changeRole, lockAccount, unlockAccount, resetPassword],
                response => Assert.Equal(expected, response.StatusCode));
        }
    }

    [Fact]
    public async Task ListReturnsOnlyStaffSortedByEmailAndMarksCurrentUserAsync()
    {
        await CreateCustomerAsync("customer-not-staff@example.com");
        var zeta = await CreateStaffAsync("zeta-list@example.com", RoleNames.Warehouse);
        var alpha = await CreateStaffAsync("alpha-list@example.com", RoleNames.Sales);

        var accounts = (await _administrator.GetFromJsonAsync<List<StaffAccountDto>>(_staffPath))!;

        Assert.DoesNotContain(accounts, item => item.Email == "customer-not-staff@example.com");
        var emails = accounts.ConvertAll(item => item.Email);
        var sortedEmails = emails.OrderBy(email => email, StringComparer.OrdinalIgnoreCase).ToList();
        Assert.Equal(sortedEmails, emails);
        Assert.True(emails.IndexOf(alpha.Email) < emails.IndexOf(zeta.Email));

        var current = Assert.Single(accounts, item => item.IsCurrentUser);
        Assert.Equal(ApiFixture.EmailFor(RoleNames.Administrator), current.Email);
        Assert.Equal(RoleNames.Administrator, current.Role);
        Assert.False(current.IsLocked);
        Assert.Null(current.LockedUntil);
    }

    [Fact]
    public async Task CreateStaffGeneratesWorkingPasswordAndRejectsDuplicatesAndInvalidInputAsync()
    {
        const string Email = "new-sales@example.com";
        using var createResponse = await _administrator.PostAsJsonAsync(
            _staffPath, new CreateStaffAccountRequest(Email, RoleNames.Sales));

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<CreatedStaffAccountDto>();
        Assert.NotNull(created);
        Assert.Equal($"/api/admin/staff/{created.Id}", createResponse.Headers.Location?.ToString());
        Assert.Equal(Email, created.Email);
        Assert.Equal(20, created.Password.Length);

        using var staffClient = api.CreateHttpsClient();
        using (var signIn = await staffClient.PostAsJsonAsync(_signInPath, new SignInRequest(Email, created.Password)))
        {
            Assert.Equal(HttpStatusCode.OK, signIn.StatusCode);
            var me = await signIn.Content.ReadFromJsonAsync<CurrentUserDto>();
            Assert.Equal([RoleNames.Sales], me!.Roles);
        }

        // Duplicate email returns 409 with fields ["email"].
        using (var duplicate = await _administrator.PostAsJsonAsync(
            _staffPath, new CreateStaffAccountRequest(Email, RoleNames.Warehouse)))
        {
            Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
            Assert.Equal(["email"], await ReadFieldsAsync(duplicate));
        }

        // Duplicate against an existing customer email also returns 409 with fields ["email"].
        const string CustomerEmail = "customer-dup@example.com";
        await CreateCustomerAsync(CustomerEmail);
        using (var customerDuplicate = await _administrator.PostAsJsonAsync(
            _staffPath, new CreateStaffAccountRequest(CustomerEmail, RoleNames.Sales)))
        {
            Assert.Equal(HttpStatusCode.Conflict, customerDuplicate.StatusCode);
            Assert.Equal(["email"], await ReadFieldsAsync(customerDuplicate));
        }

        // Bad email and bad role return 400 with field errors.
        using (var badEmail = await _administrator.PostAsJsonAsync(
            _staffPath, new CreateStaffAccountRequest("not-an-email", RoleNames.Sales)))
        {
            Assert.Equal(HttpStatusCode.BadRequest, badEmail.StatusCode);
            var errors = await ReadErrorsAsync(badEmail);
            Assert.Contains("email", errors.Keys);
        }

        using (var badRole = await _administrator.PostAsJsonAsync(
            _staffPath, new CreateStaffAccountRequest("valid-bad-role@example.com", "Owner")))
        {
            Assert.Equal(HttpStatusCode.BadRequest, badRole.StatusCode);
            var errors = await ReadErrorsAsync(badRole);
            Assert.Contains("role", errors.Keys);
        }
    }

    [Fact]
    public async Task ChangingRoleEndsOldSessionAtOnceAndUpdatesRoleAsync()
    {
        var created = await CreateStaffAsync("role-change@example.com", RoleNames.Sales);
        using var staffClient = api.CreateHttpsClient();
        using (var signIn = await staffClient.PostAsJsonAsync(
            _signInPath, new SignInRequest(created.Email, created.Password)))
        {
            Assert.Equal(HttpStatusCode.OK, signIn.StatusCode);
        }

        Assert.Equal(HttpStatusCode.OK, (await staffClient.GetAsync(_mePath)).StatusCode);

        using (var change = await _administrator.PutAsJsonAsync(
            ActionPath(created.Id, "role"), new ChangeStaffRoleRequest(RoleNames.Warehouse)))
        {
            Assert.Equal(HttpStatusCode.NoContent, change.StatusCode);
        }

        // The old cookie is refused immediately because the security stamp changed.
        Assert.Equal(HttpStatusCode.Unauthorized, (await staffClient.GetAsync(_mePath)).StatusCode);

        // Signing in again reflects the new role.
        using (var signInAgain = await staffClient.PostAsJsonAsync(
            _signInPath, new SignInRequest(created.Email, created.Password)))
        {
            Assert.Equal(HttpStatusCode.OK, signInAgain.StatusCode);
        }

        var me = await staffClient.GetFromJsonAsync<CurrentUserDto>(_mePath);
        Assert.Equal([RoleNames.Warehouse], me!.Roles);

        using var badRole = await _administrator.PutAsJsonAsync(
            ActionPath(created.Id, "role"), new ChangeStaffRoleRequest("Owner"));
        Assert.Equal(HttpStatusCode.BadRequest, badRole.StatusCode);
        var errors = await ReadErrorsAsync(badRole);
        Assert.Contains("role", errors.Keys);
    }

    [Fact]
    public async Task LockEndsSessionAndBlocksSignInAndUnlockResetsFailedAttemptsAsync()
    {
        var created = await CreateStaffAsync("lock-unlock@example.com", RoleNames.Sales);
        using var staffClient = api.CreateHttpsClient();
        using (var signIn = await staffClient.PostAsJsonAsync(
            _signInPath, new SignInRequest(created.Email, created.Password)))
        {
            Assert.Equal(HttpStatusCode.OK, signIn.StatusCode);
        }

        // Record failed sign-in attempts before admin locks the account.
        using var wrongClient = api.CreateHttpsClient();
        for (var attempt = 0; attempt < 3; attempt++)
        {
            using var wrong = await wrongClient.PostAsJsonAsync(
                _signInPath, new SignInRequest(created.Email, "wrong-password-123"));
            Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        }

        using (var lockResponse = await _administrator.PostAsync(ActionPath(created.Id, "lock"), null))
        {
            Assert.Equal(HttpStatusCode.NoContent, lockResponse.StatusCode);
        }

        // Listed as locked with lockout end far in the future.
        var afterLock = (await _administrator.GetFromJsonAsync<List<StaffAccountDto>>(_staffPath))!
            .Single(item => item.Id == created.Id);
        Assert.True(afterLock.IsLocked);
        Assert.NotNull(afterLock.LockedUntil);
        Assert.True(afterLock.LockedUntil > DateTimeOffset.UtcNow.AddYears(50));

        // Existing cookie stops working at once and sign-in is refused.
        Assert.Equal(HttpStatusCode.Unauthorized, (await staffClient.GetAsync(_mePath)).StatusCode);
        using (var blockedSignIn = await wrongClient.PostAsJsonAsync(
            _signInPath, new SignInRequest(created.Email, created.Password)))
        {
            Assert.Equal(HttpStatusCode.Unauthorized, blockedSignIn.StatusCode);
        }

        // Unlock clears lockout and resets failed attempts.
        using (var unlockResponse = await _administrator.PostAsync(ActionPath(created.Id, "unlock"), null))
        {
            Assert.Equal(HttpStatusCode.NoContent, unlockResponse.StatusCode);
        }

        var afterUnlock = (await _administrator.GetFromJsonAsync<List<StaffAccountDto>>(_staffPath))!
            .Single(item => item.Id == created.Id);
        Assert.False(afterUnlock.IsLocked);
        Assert.Null(afterUnlock.LockedUntil);

        await using (var scope = api.Services.CreateAsyncScope())
        {
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
            var user = (await userManager.FindByEmailAsync(created.Email))!;
            Assert.Equal(0, user.AccessFailedCount);
        }

        using var restoredSignIn = await wrongClient.PostAsJsonAsync(
            _signInPath, new SignInRequest(created.Email, created.Password));
        Assert.Equal(HttpStatusCode.OK, restoredSignIn.StatusCode);
    }

    [Fact]
    public async Task ResetPasswordWorksOldPasswordFailsAndOldSessionEndsAsync()
    {
        var created = await CreateStaffAsync("reset-pw@example.com", RoleNames.Warehouse);
        using var oldSession = api.CreateHttpsClient();
        using (var signIn = await oldSession.PostAsJsonAsync(
            _signInPath, new SignInRequest(created.Email, created.Password)))
        {
            Assert.Equal(HttpStatusCode.OK, signIn.StatusCode);
        }

        ResetPasswordDto reset;
        using (var response = await _administrator.PostAsync(ActionPath(created.Id, "reset-password"), null))
        {
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            reset = (await response.Content.ReadFromJsonAsync<ResetPasswordDto>())!;
        }

        Assert.Equal(20, reset.Password.Length);
        Assert.NotEqual(created.Password, reset.Password);

        // Old cookie stops working at once.
        Assert.Equal(HttpStatusCode.Unauthorized, (await oldSession.GetAsync(_mePath)).StatusCode);

        // Old password fails, new password works.
        using var freshClient = api.CreateHttpsClient();
        using (var oldAttempt = await freshClient.PostAsJsonAsync(
            _signInPath, new SignInRequest(created.Email, created.Password)))
        {
            Assert.Equal(HttpStatusCode.Unauthorized, oldAttempt.StatusCode);
        }

        using var newAttempt = await freshClient.PostAsJsonAsync(
            _signInPath, new SignInRequest(created.Email, reset.Password));
        Assert.Equal(HttpStatusCode.OK, newAttempt.StatusCode);
    }

    [Fact]
    public async Task LastUnlockedAdministratorAndSelfProtectionAreEnforcedAsync()
    {
        var accounts = (await _administrator.GetFromJsonAsync<List<StaffAccountDto>>(_staffPath))!;
        var currentAdmin = Assert.Single(accounts, item => item.IsCurrentUser);

        var deletePath = new Uri($"/api/admin/staff/{currentAdmin.Id}", UriKind.Relative);
        using var selfOnly = await _administrator.DeleteAsync(deletePath);
        Assert.Equal(HttpStatusCode.Conflict, selfOnly.StatusCode);
        Assert.Equal("self", await ReadReasonAsync(selfOnly));

        // Only one unlocked administrator exists -> 409 lastAdministrator.
        using (var lockLast = await _administrator.PostAsync(ActionPath(currentAdmin.Id, "lock"), null))
        {
            Assert.Equal(HttpStatusCode.Conflict, lockLast.StatusCode);
            Assert.Equal("lastAdministrator", await ReadReasonAsync(lockLast));
        }

        using (var demoteLast = await _administrator.PutAsJsonAsync(
            ActionPath(currentAdmin.Id, "role"), new ChangeStaffRoleRequest(RoleNames.Sales)))
        {
            Assert.Equal(HttpStatusCode.Conflict, demoteLast.StatusCode);
            Assert.Equal("lastAdministrator", await ReadReasonAsync(demoteLast));
        }

        // Add a second unlocked administrator -> self-lock and self-role-change return 400.
        var secondAdmin = await CreateStaffAsync("second-admin@example.com", RoleNames.Administrator);
        try
        {
            using var self = await _administrator.DeleteAsync(deletePath);
            Assert.Equal(HttpStatusCode.Conflict, self.StatusCode);
            Assert.Equal("self", await ReadReasonAsync(self));
            using (var lockSelf = await _administrator.PostAsync(ActionPath(currentAdmin.Id, "lock"), null))
            {
                Assert.Equal(HttpStatusCode.BadRequest, lockSelf.StatusCode);
            }

            using (var changeSelfRole = await _administrator.PutAsJsonAsync(
                ActionPath(currentAdmin.Id, "role"), new ChangeStaffRoleRequest(RoleNames.Sales)))
            {
                Assert.Equal(HttpStatusCode.BadRequest, changeSelfRole.StatusCode);
            }

            // Locking the second administrator succeeds; now currentAdmin is again the last unlocked administrator.
            using (var lockSecond = await _administrator.PostAsync(ActionPath(secondAdmin.Id, "lock"), null))
            {
                Assert.Equal(HttpStatusCode.NoContent, lockSecond.StatusCode);
            }

            using var lockLastAgain = await _administrator.PostAsync(ActionPath(currentAdmin.Id, "lock"), null);
            Assert.Equal(HttpStatusCode.Conflict, lockLastAgain.StatusCode);
            Assert.Equal("lastAdministrator", await ReadReasonAsync(lockLastAgain));
        }
        finally
        {
            using var unlockSecond = await _administrator.PostAsync(ActionPath(secondAdmin.Id, "unlock"), null);
            using var demoteSecond = await _administrator.PutAsJsonAsync(
                ActionPath(secondAdmin.Id, "role"), new ChangeStaffRoleRequest(RoleNames.Warehouse));
        }
    }

    [Fact]
    public async Task EmailChangeRevokesSessionsAndHistoryPreventsDeletionAsync()
    {
        var member = await CreateStaffAsync("before@example.com", RoleNames.Sales);
        using var session = api.CreateHttpsClient();
        using var login = await session.PostAsJsonAsync(_signInPath, new SignInRequest(member.Email, member.Password));
        login.EnsureSuccessStatusCode();
        var path = ActionPath(member.Id, "email");
        using var invalid = await _administrator.PutAsJsonAsync(path, new { email = "invalid" });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        await CreateCustomerAsync("taken@example.com");
        using var taken = await _administrator.PutAsJsonAsync(path, new { email = "taken@example.com" });
        Assert.Equal(HttpStatusCode.Conflict, taken.StatusCode);
        Assert.Equal(["email"], await ReadFieldsAsync(taken));
        using var changed = await _administrator.PutAsJsonAsync(path, new { email = "after@example.com" });
        Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await session.GetAsync(_mePath)).StatusCode);
        using var again = await session.PostAsJsonAsync(_signInPath, new SignInRequest("after@example.com", member.Password));
        again.EnsureSuccessStatusCode();
        using var note = await session.PostAsJsonAsync(new Uri("/api/admin/customers/notes", UriKind.Relative),
            new { email = "buyer@example.com", text = "Contact" });
        note.EnsureSuccessStatusCode();
        using var blocked = await _administrator.DeleteAsync(new Uri($"/api/admin/staff/{member.Id}", UriKind.Relative));
        Assert.Equal(HttpStatusCode.Conflict, blocked.StatusCode);
        Assert.Equal("hasHistory", await ReadReasonAsync(blocked));
        var unused = await CreateStaffAsync("unused@example.com", RoleNames.Warehouse);
        var target = new Uri($"/api/admin/staff/{unused.Id}", UriKind.Relative);
        Assert.Equal(HttpStatusCode.Forbidden, (await _sales.DeleteAsync(target)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await _administrator.DeleteAsync(target)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _administrator.DeleteAsync(target)).StatusCode);
    }

    [Fact]
    public async Task UnknownIdAndNonStaffAccountReturnNotFoundAsync()
    {
        var customerId = await CreateCustomerAsync("customer-404@example.com");
        int[] targetIds = [999_999, customerId];

        foreach (var targetId in targetIds)
        {
            using var role = await _administrator.PutAsJsonAsync(
                ActionPath(targetId, "role"), new ChangeStaffRoleRequest(RoleNames.Sales));
            using var lockAccount = await _administrator.PostAsync(ActionPath(targetId, "lock"), null);
            using var unlockAccount = await _administrator.PostAsync(ActionPath(targetId, "unlock"), null);
            using var reset = await _administrator.PostAsync(ActionPath(targetId, "reset-password"), null);

            Assert.All(
                [role, lockAccount, unlockAccount, reset],
                response => Assert.Equal(HttpStatusCode.NotFound, response.StatusCode));
        }
    }

    private static Uri ActionPath(int id, string action) =>
        new($"/api/admin/staff/{id}/{action}", UriKind.Relative);

    private async Task<CreatedStaffAccountDto> CreateStaffAsync(string email, string role)
    {
        using var response = await _administrator.PostAsJsonAsync(
            _staffPath, new CreateStaffAccountRequest(email, role));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CreatedStaffAccountDto>())!;
    }

    private async Task<int> CreateCustomerAsync(string email)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var user = new User { UserName = email, Email = email, EmailConfirmed = true };
        var result = await userManager.CreateAsync(user, "customer-password-1234");
        Assert.True(result.Succeeded);
        return user.Id;
    }

    private static async Task<string[]> ReadFieldsAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return [.. document.RootElement.GetProperty("fields").EnumerateArray().Select(item => item.GetString()!)];
    }

    private static async Task<string> ReadReasonAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.GetProperty("reason").GetString()!;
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
