using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Carts;
using Shop.Application.Customers;
using Shop.Application.Notifications;
using Shop.Application.Orders;
using Shop.Application.Users;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Infrastructure;
using Shop.Infrastructure.Notifications;
using Shop.Infrastructure.Persistence;
using static Shop.Tests.Api.CustomerApiFixture;

namespace Shop.Tests.Api.Controllers;

public class AccountControllerTests(CustomerApiFixture api) : IClassFixture<CustomerApiFixture>
{
    private const string NewPassword = "a brand new passphrase";

    private static readonly Uri _confirm = new("/api/account/confirm-email", UriKind.Relative);

    private static readonly Uri _resend = new("/api/account/confirm-email/resend", UriKind.Relative);

    private static readonly Uri _signIn = new("/api/account/sign-in", UriKind.Relative);

    private static readonly Uri _signOut = new("/api/account/sign-out", UriKind.Relative);

    private static readonly Uri _me = new("/api/account/me", UriKind.Relative);

    private static readonly Uri _profile = new("/api/account/profile", UriKind.Relative);

    private static readonly Uri _password = new("/api/account/password", UriKind.Relative);

    private static readonly Uri _forgotPassword = new("/api/account/forgot-password", UriKind.Relative);

    private static readonly Uri _resetPassword = new("/api/account/reset-password", UriKind.Relative);

    private static readonly Uri _delete = new("/api/account/delete", UriKind.Relative);

    private static readonly Uri _orders = new("/api/account/orders", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    [Fact]
    public async Task RegisteringSignsInWithTheCustomerCookieAsync()
    {
        using var client = api.CreateHttpsClient();
        var email = NewEmail();

        using var response = await RegisterAsync(client, email, phone: "+84 912 345 678", rememberMe: true);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var customer = await response.Content.ReadFromJsonAsync<CustomerDto>();
        Assert.Equal(new CustomerDto("Nguyễn Văn A", email, "0912345678"), customer);
        Assert.False(customer!.EmailConfirmed);
        Assert.Contains((email, Language.Vi), api.Notifications.EmailConfirmations);
        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"));
        Assert.StartsWith("EShop.Customer=", cookie, StringComparison.Ordinal);
        Assert.Contains("; secure", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("; httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("; samesite=lax", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("expires", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Equal(customer, await client.GetFromJsonAsync<CustomerDto>(_me));

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var user = await context.Users.SingleAsync(item => item.Email == email);
        Assert.NotNull(user.ConsentAt);
    }

    [Fact]
    public async Task GuestsAreNotSignedInAsync()
    {
        using var client = api.CreateHttpsClient();

        using var me = await client.GetAsync(_me);
        using var orders = await client.GetAsync(_orders);

        Assert.Equal(HttpStatusCode.NoContent, me.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, orders.StatusCode);
    }

    [Fact]
    public async Task RegisteringChecksEveryFieldAsync()
    {
        using var client = api.CreateHttpsClient();

        using var invalid = await client.PostAsJsonAsync(
            RegisterPath,
            new RegisterCustomerRequest(" ", "not-an-email", "12", Password, HasConsented: false, RememberMe: false), _jsonOptions);
        using var shortPassword = await client.PostAsJsonAsync(
            RegisterPath,
            new RegisterCustomerRequest("Trần B", NewEmail(), null, "too short", HasConsented: true, RememberMe: false), _jsonOptions);

        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        var errors = await ReadErrorsAsync(invalid);
        Assert.Equal(["required"], errors["fullName"]);
        Assert.Equal(["invalid"], errors["email"]);
        Assert.Equal(["invalid"], errors["phone"]);
        Assert.Equal(["required"], errors["hasConsented"]);
        Assert.Equal(HttpStatusCode.BadRequest, shortPassword.StatusCode);
        Assert.Equal(["tooShort"], (await ReadErrorsAsync(shortPassword))["password"]);
        Assert.Equal(HttpStatusCode.NoContent, (await client.GetAsync(_me)).StatusCode);
    }

    [Fact]
    public async Task AnEmailHasOneAccountAsync()
    {
        var email = await RegisterNewAsync();
        using var client = api.CreateHttpsClient();

        using var again = await RegisterAsync(client, email.ToUpperInvariant());
        using var staff = await RegisterAsync(client, ApiFixture.EmailFor(RoleNames.Sales));

        Assert.Equal(HttpStatusCode.Conflict, again.StatusCode);
        Assert.Equal(["email"], await ReadFieldsAsync(again));
        Assert.Equal(HttpStatusCode.Conflict, staff.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.GetAsync(_me)).StatusCode);
    }

    [Fact]
    public async Task SignInChecksThePasswordAndRemembersOnlyWhenAskedAsync()
    {
        var email = await RegisterNewAsync();
        using var client = api.CreateHttpsClient();

        using var wrong = await SignInAsync(client, email, "a wrong password");
        using var unknown = await SignInAsync(client, NewEmail(), "a wrong password");
        using var right = await SignInAsync(client, email, Password);

        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknown.StatusCode);
        Assert.Equal(await ReadTitleAsync(wrong), await ReadTitleAsync(unknown));
        Assert.Equal(HttpStatusCode.OK, right.StatusCode);
        var cookie = Assert.Single(right.Headers.GetValues("Set-Cookie"));
        Assert.DoesNotContain("expires", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Equal(email, (await client.GetFromJsonAsync<CustomerDto>(_me))!.Email);
    }

    [Fact]
    public async Task EachKindOfAccountSignsInOnlyOnItsOwnSideAsync()
    {
        var email = await RegisterNewAsync();
        using var client = api.CreateHttpsClient();

        using var staffInShop = await SignInAsync(
            client, ApiFixture.EmailFor(RoleNames.Administrator), api.PasswordFor(RoleNames.Administrator));
        using var customerInAdmin = await client.PostAsJsonAsync(
            new Uri("/api/auth/sign-in", UriKind.Relative), new SignInRequest(email, Password));

        Assert.Equal(HttpStatusCode.Unauthorized, staffInShop.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, customerInAdmin.StatusCode);
        Assert.Equal(await ReadTitleAsync(staffInShop), await ReadTitleAsync(await SignInAsync(client, email, "x")));
    }

    [Fact]
    public async Task TheTwoSessionsNeverStandInForEachOtherAsync()
    {
        using var customer = await api.CreateSignedInCustomerAsync();
        using var staff = await api.CreateSignedInClientAsync(RoleNames.Administrator);

        using var customerAsStaff = await customer.GetAsync(new Uri("/api/auth/me", UriKind.Relative));
        using var customerInAdmin = await customer.GetAsync(new Uri("/api/admin/orders", UriKind.Relative));
        using var staffAsCustomer = await staff.GetAsync(_me);
        using var staffOrders = await staff.GetAsync(_orders);

        Assert.Equal(HttpStatusCode.Unauthorized, customerAsStaff.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, customerInAdmin.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, staffAsCustomer.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, staffOrders.StatusCode);
    }

    [Fact]
    public async Task SigningOutEndsTheSessionAsync()
    {
        using var client = await api.CreateSignedInCustomerAsync();

        using var response = await client.PostAsync(_signOut, null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.GetAsync(_me)).StatusCode);
    }

    [Fact]
    public async Task CustomersChangeTheirNameAndPhoneAsync()
    {
        var email = NewEmail();
        using var client = api.CreateHttpsClient();
        (await RegisterAsync(client, email)).Dispose();

        using var invalid = await client.PutAsJsonAsync(_profile, new UpdateCustomerProfileRequest(string.Empty, "abc"));
        using var changed = await client.PutAsJsonAsync(
            _profile, new UpdateCustomerProfileRequest("  Lê Thị C ", "0987.654.321"));
        var afterChange = await client.GetFromJsonAsync<CustomerDto>(_me);
        using var cleared = await client.PutAsJsonAsync(_profile, new UpdateCustomerProfileRequest("Lê Thị C", null));

        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        var errors = await ReadErrorsAsync(invalid);
        Assert.Equal(["required"], errors["fullName"]);
        Assert.Equal(["invalid"], errors["phone"]);
        Assert.Equal(HttpStatusCode.OK, changed.StatusCode);
        Assert.Equal(new CustomerDto("Lê Thị C", email, "0987654321"), afterChange);
        Assert.Null((await cleared.Content.ReadFromJsonAsync<CustomerDto>())!.Phone);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(_me)).StatusCode);
    }

    [Fact]
    public async Task ChangingThePasswordEndsOnlyTheOtherSessionsAsync()
    {
        var email = await RegisterNewAsync();
        using var here = await SignInClientAsync(email);
        using var elsewhere = await SignInClientAsync(email);

        using var wrong = await here.PutAsJsonAsync(_password, new ChangePasswordRequest("a wrong password", NewPassword));
        using var response = await here.PutAsJsonAsync(_password, new ChangePasswordRequest(Password, NewPassword));

        Assert.Equal(["wrongPassword"], (await ReadErrorsAsync(wrong))["currentPassword"]);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await here.GetAsync(_me)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await elsewhere.GetAsync(_me)).StatusCode);
        using var client = api.CreateHttpsClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await SignInAsync(client, email, Password)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SignInAsync(client, email, NewPassword)).StatusCode);
    }

    [Fact]
    public async Task ForgotPasswordAnswersTheSameForEveryEmailAsync()
    {
        var email = await RegisterNewAsync();
        var unknown = NewEmail();
        using var client = api.CreateHttpsClient();

        using var known = await client.PostAsJsonAsync(
            _forgotPassword, new ForgotPasswordRequest(email, Language.En), _jsonOptions);
        using var missing = await client.PostAsJsonAsync(
            _forgotPassword, new ForgotPasswordRequest(unknown, Language.Vi), _jsonOptions);

        Assert.Equal(HttpStatusCode.NoContent, known.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, missing.StatusCode);
        Assert.Contains((email, Language.En), api.Notifications.PasswordResets);
        Assert.Contains((unknown, Language.Vi), api.Notifications.PasswordResets);
    }

    [Fact]
    public async Task AResetLinkSetsANewPasswordOnceAndEndsEverySessionAsync()
    {
        var email = await RegisterNewAsync();
        using var session = await SignInClientAsync(email);
        var (message, link) = await SendResetEmailAsync(email, Language.En);
        using var client = api.CreateHttpsClient();

        using var reset = await client.PostAsJsonAsync(
            _resetPassword, new ResetPasswordRequest(link.Email, link.Token, NewPassword));
        using var again = await client.PostAsJsonAsync(
            _resetPassword, new ResetPasswordRequest(link.Email, link.Token, "yet another passphrase"));

        Assert.Equal("Reset your password", message.Subject);
        Assert.Equal(email, link.Email);
        Assert.Equal(HttpStatusCode.NoContent, reset.StatusCode);
        Assert.Equal(["invalidToken"], (await ReadErrorsAsync(again))["token"]);
        Assert.Equal(HttpStatusCode.NoContent, (await session.GetAsync(_me)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SignInAsync(client, email, Password)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SignInAsync(client, email, NewPassword)).StatusCode);
    }

    [Fact]
    public async Task AResetNeedsAValidLinkAndPasswordAsync()
    {
        var email = await RegisterNewAsync();
        var (_, link) = await SendResetEmailAsync(email, Language.Vi);
        using var client = api.CreateHttpsClient();

        using var wrongToken = await client.PostAsJsonAsync(
            _resetPassword, new ResetPasswordRequest(email, "not a token", NewPassword));
        using var unknownEmail = await client.PostAsJsonAsync(
            _resetPassword, new ResetPasswordRequest(NewEmail(), link.Token, NewPassword));
        using var shortPassword = await client.PostAsJsonAsync(
            _resetPassword, new ResetPasswordRequest(email, link.Token, "too short"));

        Assert.Equal(["invalidToken"], (await ReadErrorsAsync(wrongToken))["token"]);
        Assert.Equal(["invalidToken"], (await ReadErrorsAsync(unknownEmail))["token"]);
        Assert.Equal(["tooShort"], (await ReadErrorsAsync(shortPassword))["newPassword"]);
        Assert.Equal(HttpStatusCode.OK, (await SignInAsync(client, email, Password)).StatusCode);
    }

    [Fact]
    public async Task ResetLinksAreOnlyForCustomerAccountsAsync()
    {
        var staffEmail = ApiFixture.EmailFor(RoleNames.Sales);
        var unknown = NewEmail();
        await using var scope = api.Services.CreateAsyncScope();
        var jobs = scope.ServiceProvider.GetRequiredService<NotificationJobs>();

        await jobs.SendPasswordResetAsync(staffEmail, Language.Vi, CancellationToken.None);
        await jobs.SendPasswordResetAsync(unknown, Language.Vi, CancellationToken.None);

        Assert.DoesNotContain(api.SentEmails.Messages, message => message.To == staffEmail || message.To == unknown);
    }

    [Fact]
    public async Task ConfirmationKeepsTheSessionAndStopsResendsAsync()
    {
        using var client = api.CreateHttpsClient();
        var email = "test+" + NewEmail();
        using var guest = api.CreateHttpsClient();
        using var unauthorized = await guest.PostAsJsonAsync(_resend, new { language = "vi" });
        Assert.Equal(HttpStatusCode.Unauthorized, unauthorized.StatusCode);

        using var registration = await client.PostAsJsonAsync(RegisterPath, new
        {
            fullName = "Test Customer",
            email,
            password = Password,
            hasConsented = true,
            language = "en",
        });
        Assert.Equal(HttpStatusCode.Created, registration.StatusCode);
        Assert.False((await registration.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("emailConfirmed").GetBoolean());
        Assert.Contains((email, Language.En), api.Notifications.EmailConfirmations);
        using var resend = await client.PostAsJsonAsync(_resend, new { language = "vi" });
        Assert.Equal(HttpStatusCode.NoContent, resend.StatusCode);
        Assert.Contains((email, Language.Vi), api.Notifications.EmailConfirmations);

        var link = await SendConfirmationAsync(email);
        Assert.Equal(email, link.Email);
        using var confirmed = await client.PostAsJsonAsync(_confirm, link);
        Assert.Equal(HttpStatusCode.NoContent, confirmed.StatusCode);
        Assert.True((await client.GetFromJsonAsync<CustomerDto>(_me))!.EmailConfirmed);
        using var repeat = await guest.PostAsJsonAsync(_confirm, link);
        Assert.Equal(HttpStatusCode.NoContent, repeat.StatusCode);
        // A confirmed account still needs a valid token, so a made-up one cannot reveal that the email has an account.
        using var guessed = await guest.PostAsJsonAsync(_confirm, link with { Token = "bad" });
        Assert.Equal(["invalidToken"], (await ReadErrorsAsync(guessed))["token"]);
        using var skipped = await client.PostAsJsonAsync(_resend, new { language = "en" });
        Assert.Equal(HttpStatusCode.NoContent, skipped.StatusCode);
        Assert.Equal(2, api.Notifications.EmailConfirmations.Count(item => item.Email == email));
        await using var scope = api.Services.CreateAsyncScope();
        var jobs = scope.ServiceProvider.GetRequiredService<NotificationJobs>();
        await jobs.SendEmailConfirmationAsync(email, Language.En, CancellationToken.None);
        Assert.Single(api.SentEmails.Messages, item => item.To == email);
    }

    [Fact]
    public async Task InvalidUnknownStaffAndExpiredLinksHaveTheSameErrorAsync()
    {
        var email = await RegisterNewAsync();
        var link = await SendConfirmationAsync(email);
        var staff = ApiFixture.EmailFor(RoleNames.Sales);
        using var client = api.CreateHttpsClient();
        foreach (var invalid in new[] { link with { Token = "bad" }, link with { Email = NewEmail() }, link with { Email = staff } })
        {
            using var response = await client.PostAsJsonAsync(_confirm, invalid);
            Assert.Equal(["invalidToken"], (await ReadErrorsAsync(response))["token"]);
        }

        Assert.False(await api.Services.ConfirmCustomerEmailAsync(staff));
        Assert.False(await api.Services.ConfirmCustomerEmailAsync(NewEmail()));
        await using var factory = api.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.PostConfigure<DataProtectionTokenProviderOptions>("EmailConfirmationTokenProvider", options =>
            {
                Assert.Equal(TimeSpan.FromHours(24), options.TokenLifespan);
                options.TokenLifespan = TimeSpan.Zero;
            })));
        using var expiredClient = factory.CreateClient();
        using var expired = await expiredClient.PostAsJsonAsync(_confirm, link);
        Assert.Equal(["invalidToken"], (await ReadErrorsAsync(expired))["token"]);
        using var valid = await client.PostAsJsonAsync(_confirm, link);
        Assert.Equal(HttpStatusCode.NoContent, valid.StatusCode);
    }

    private async Task<ConfirmEmailRequest> SendConfirmationAsync(string email)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var jobs = scope.ServiceProvider.GetRequiredService<NotificationJobs>();
        await jobs.SendEmailConfirmationAsync(email, Language.En, CancellationToken.None);
        var message = Assert.Single(api.SentEmails.Messages, item => item.To == email);
        Assert.Contains("24 hours", message.TextBody, StringComparison.Ordinal);
        var link = ReadAccountLink(message, "/en/confirm-email");
        return new(link.Email, link.Token);
    }

    [Fact]
    public async Task OrdersPlacedWhileSignedInStayInThatAccountOnlyAsync()
    {
        var productId = await api.CreateProductAsync();
        using var customer = await api.CreateConfirmedCustomerAsync();
        using var other = await api.CreateSignedInCustomerAsync();
        var code = await PlaceOrderAsync(customer, productId);

        var orders = await customer.GetFromJsonAsync<CustomerOrderSummaryDto[]>(_orders, _jsonOptions);
        var order = Assert.Single(orders!);
        Assert.Equal(code, order.Code);
        Assert.Equal(OrderStatus.New, order.Status);
        Assert.Equal(PaymentStatus.Unpaid, order.PaymentStatus);
        Assert.Equal(CurrencyCode.Vnd, order.Currency);
        Assert.Equal(Price, order.Total);
        Assert.Equal(1, order.Quantity);
        Assert.Single(order.ProductNames);
        using var detail = await customer.GetAsync(OrderPath(code));
        Assert.Equal(HttpStatusCode.OK, detail.StatusCode);
        Assert.Equal(code, (await detail.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!.Code);
        Assert.Empty((await other.GetFromJsonAsync<CustomerOrderSummaryDto[]>(_orders, _jsonOptions))!);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(OrderPath(code))).StatusCode);
    }

    [Fact]
    public async Task DeletingTheAccountKeepsItsOrdersAsync()
    {
        var productId = await api.CreateProductAsync();
        var email = NewEmail();
        using var client = api.CreateHttpsClient();
        (await RegisterAsync(client, email, phone: "+84 987 222 333")).Dispose();
        await api.ConfirmCustomerAsync(email);
        var code = await PlaceOrderAsync(client, productId);
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        var notes = new Uri("/api/admin/customers/notes", UriKind.Relative);
        var other = NewEmail();
        foreach (var body in new object[] { new { email, text = "email" }, new { phone = "0987222333", text = "phone" }, new { email = other, text = "keep" } })
        {
            using var created = await sales.PostAsJsonAsync(notes, body);
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        }

        using var wrong = await client.PostAsJsonAsync(_delete, new DeleteCustomerAccountRequest("a wrong password"));
        using var response = await client.PostAsJsonAsync(_delete, new DeleteCustomerAccountRequest(Password));

        Assert.Equal(["wrongPassword"], (await ReadErrorsAsync(wrong))["password"]);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.GetAsync(_me)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SignInAsync(client, email, Password)).StatusCode);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        Assert.False(await context.Users.AnyAsync(user => user.Email == email));
        Assert.Null((await context.Orders.SingleAsync(order => order.Code == code)).UserId);
        Assert.False(await context.CustomerNotes.AnyAsync(n => n.Email == email || n.Phone == "0987222333"));
        Assert.True(await context.CustomerNotes.AnyAsync(n => n.Email == other));
    }

    private static Uri OrderPath(string code) => new($"/api/account/orders/{code}", UriKind.Relative);

    private static Task<HttpResponseMessage> SignInAsync(HttpClient client, string email, string password) =>
        client.PostAsJsonAsync(_signIn, new CustomerSignInRequest(email, password, RememberMe: false));

    private static async Task<Dictionary<string, string[]>> ReadErrorsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.GetProperty("errors").EnumerateObject().ToDictionary(
            property => property.Name,
            property => property.Value.EnumerateArray().Select(item => item.GetString()!).ToArray());
    }

    private static async Task<string[]> ReadFieldsAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return [.. document.RootElement.GetProperty("fields").EnumerateArray().Select(item => item.GetString()!)];
    }

    private static async Task<string?> ReadTitleAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.TryGetProperty("title", out var title) ? title.GetString() : null;
    }

    private static async Task<string> PlaceOrderAsync(HttpClient client, int productId)
    {
        var request = new PlaceOrderRequest(
            Guid.NewGuid(),
            Language.Vi,
            "Nguyễn Văn A",
            "0912345678",
            null,
            "VN",
            "Hà Nội",
            "123 Phố Huế",
            null,
            PaymentMethod.CashOnDelivery,
            HasConsented: true,
            [new CartItemRequest(productId, 1)],
            Price);
        using var response = await client.PostAsJsonAsync(new Uri("/api/orders", UriKind.Relative), request, _jsonOptions);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!.Code;
    }

    private async Task<string> RegisterNewAsync()
    {
        var email = NewEmail();
        using var client = api.CreateHttpsClient();
        using var response = await RegisterAsync(client, email);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return email;
    }

    private async Task<HttpClient> SignInClientAsync(string email)
    {
        var client = api.CreateHttpsClient();
        using var response = await SignInAsync(client, email, Password);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    /// <summary>Runs the queued job, as Hangfire would, and reads the link from the email.</summary>
    private async Task<(EmailMessage Message, (string Email, string Token) Link)>
        SendResetEmailAsync(string email, Language language)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var jobs = scope.ServiceProvider.GetRequiredService<NotificationJobs>();
        await jobs.SendPasswordResetAsync(email, language, CancellationToken.None);

        var message = Assert.Single(api.SentEmails.Messages, item => item.To == email);
        var page = language == Language.En ? "/en/reset-password" : "/vi/reset-password";
        return (message, ReadAccountLink(message, page));
    }

    private static (string Email, string Token) ReadAccountLink(EmailMessage message, string page)
    {
        var line = Assert.Single(
            message.TextBody.Split('\n', StringSplitOptions.TrimEntries),
            item => item.StartsWith($"https://shop.example{page}#", StringComparison.Ordinal));
        var values = new Uri(line).Fragment.TrimStart('#').Split('&')
            .Select(pair => pair.Split('=', 2))
            .ToDictionary(pair => pair[0], pair => Uri.UnescapeDataString(pair[1]));
        Assert.Contains($"href=\"{WebUtility.HtmlEncode(line)}\"", message.HtmlBody, StringComparison.Ordinal);
        return (values["email"], values["token"]);
    }
}
