using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Shop.Application.Chats;
using Shop.Application.Notifications;
using Shop.Application.Users;
using Shop.Infrastructure;
using Shop.Tests.Infrastructure.Persistence;

namespace Shop.Tests.Api;

/// <summary>Runs the API on a temporary database, with one account for each role.</summary>
public class ApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly DatabaseFixture _database = new();

    private readonly DirectoryInfo _uploads = Directory.CreateTempSubdirectory("EShopTests_");

    private readonly Dictionary<string, string> _passwords = [];

    /// <summary>High by default, because every test client shares one address.</summary>
    protected virtual int SignInsPerMinute => 10_000;

    protected virtual int ChangePasswordsPerMinute => 10_000;

    protected virtual int OrdersPerMinute => 10_000;

    protected virtual int LookupsPerMinute => 10_000;

    protected virtual int WarrantyLookupsPerMinute => 10_000;

    protected virtual int LeadsPerMinute => 10_000;

    protected virtual int QuestionsPerMinute => 10_000;
    protected virtual int ReviewsPerMinute => 10_000;

    protected virtual int RepairsPerMinute => 10_000;

    protected virtual int RegistrationsPerMinute => 10_000;

    protected virtual int PasswordResetsPerMinute => 10_000;
    protected virtual int EmailConfirmationsPerMinute => 10_000;

    protected virtual int QuotePdfsPerMinute => 10_000;

    protected virtual int ChatMessagesPerMinute => 10_000;

    protected virtual int PaymentsPerMinute => 10_000;

    /// <summary>A made-up VNPay merchant account, so tests can sign answers the way VNPay does.</summary>
    public const string VnPayTmnCode = "TESTCODE";

    public const string VnPayHashSecret = "TESTSECRET0123456789";

    public FakeNotificationScheduler Notifications { get; } = new();

    public FakeEmailSender SentEmails { get; } = new();

    public FakeChatClient Chat { get; } = new();

    public FakeChatClientProvider ChatProvider => _chatProvider ??= new FakeChatClientProvider(Chat);

    private FakeChatClientProvider? _chatProvider;

    /// <summary>The names of the files in the upload folder.</summary>
    public IEnumerable<string> UploadedFileNames =>
        _uploads.EnumerateFiles("*", SearchOption.AllDirectories).Select(file => file.Name);

    public static string EmailFor(string role) => $"{role.ToLowerInvariant()}@example.com";

    public string PasswordFor(string role) => _passwords[role];

    /// <summary>A client that uses HTTPS, because the session cookie requires it.</summary>
    public async Task<HttpClient> CreateConfirmedCustomerAsync()
    {
        var client = CreateHttpsClient();
        await RegisterConfirmedCustomerAsync(client);
        return client;
    }

    public async Task RegisterConfirmedCustomerAsync(HttpClient client)
    {
        var email = CustomerApiFixture.NewEmail();
        using var response = await CustomerApiFixture.RegisterAsync(client, email);
        response.EnsureSuccessStatusCode();
        await ConfirmCustomerAsync(email);
    }

    public async Task ConfirmCustomerAsync(string email) =>
        Assert.True(await Services.ConfirmCustomerEmailAsync(email));

    public HttpClient CreateHttpsClient() => CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
        AllowAutoRedirect = false,
    });

    public async Task<HttpClient> CreateSignedInClientAsync(string role)
    {
        var client = CreateHttpsClient();
        using var response = await client.PostAsJsonAsync(
            "/api/auth/sign-in", new SignInRequest(EmailFor(role), PasswordFor(role)));
        response.EnsureSuccessStatusCode();
        return client;
    }

    public async Task InitializeAsync()
    {
        await _database.InitializeAsync();
        foreach (var role in RoleNames.All)
        {
            _passwords[role] = await Services.SetUpStaffAccountAsync(EmailFor(role), role);
        }
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await DisposeAsync();
        await _database.DisposeAsync();
        _uploads.Delete(recursive: true);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:ShopDatabase", _database.ConnectionString);
        builder.UseSetting("FileStorage:RootPath", _uploads.FullName);
        builder.UseSetting("SignIn:AttemptsPerMinute", $"{SignInsPerMinute}");
        builder.UseSetting("RateLimits:ChangePasswordPerMinute", $"{ChangePasswordsPerMinute}");
        builder.UseSetting("RateLimits:OrdersPerMinute", $"{OrdersPerMinute}");
        builder.UseSetting("RateLimits:QuestionsPerMinute", $"{QuestionsPerMinute}");
        builder.UseSetting("RateLimits:ReviewsPerMinute", $"{ReviewsPerMinute}");
        builder.UseSetting("RateLimits:CartSummariesPerMinute", "10000");
        builder.UseSetting("RateLimits:LookupsPerMinute", $"{LookupsPerMinute}");
        builder.UseSetting("RateLimits:WarrantyLookupsPerMinute", $"{WarrantyLookupsPerMinute}");
        builder.UseSetting("RateLimits:LeadsPerMinute", $"{LeadsPerMinute}");
        builder.UseSetting("RateLimits:RepairsPerMinute", $"{RepairsPerMinute}");
        builder.UseSetting("RateLimits:RegistrationsPerMinute", $"{RegistrationsPerMinute}");
        builder.UseSetting("RateLimits:PasswordResetsPerMinute", $"{PasswordResetsPerMinute}");
        builder.UseSetting("RateLimits:EmailConfirmationsPerMinute", $"{EmailConfirmationsPerMinute}");
        builder.UseSetting("RateLimits:QuotePdfsPerMinute", $"{QuotePdfsPerMinute}");
        builder.UseSetting("RateLimits:DescriptionDraftsPerMinute", "10000");
        builder.UseSetting("Ai:Enabled", "true");
        builder.UseSetting("RateLimits:ChatMessagesPerMinute", $"{ChatMessagesPerMinute}");
        builder.UseSetting("RateLimits:PaymentsPerMinute", $"{PaymentsPerMinute}");
        builder.UseSetting("VnPay:TmnCode", VnPayTmnCode);
        builder.UseSetting("VnPay:HashSecret", VnPayHashSecret);
        builder.UseSetting("BackgroundJobs:Enabled", "false");
        builder.UseSetting("Site:BaseUrl", "https://shop.example");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<INotificationScheduler>();
            services.AddSingleton<INotificationScheduler>(Notifications);
            services.RemoveAll<IEmailSender>();
            services.AddSingleton<IEmailSender>(SentEmails);
            services.RemoveAll<IChatClientProvider>();
            services.AddSingleton<IChatClientProvider>(ChatProvider);
            services.AddControllers().AddApplicationPart(typeof(ApiFixture).Assembly);
        });
    }
}
