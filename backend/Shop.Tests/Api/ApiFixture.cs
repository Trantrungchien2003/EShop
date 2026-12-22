using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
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

    protected virtual int LeadsPerMinute => 10_000;

    protected virtual int RegistrationsPerMinute => 10_000;

    protected virtual int PasswordResetsPerMinute => 10_000;

    protected virtual int QuotePdfsPerMinute => 10_000;

    public FakeNotificationScheduler Notifications { get; } = new();

    public FakeEmailSender SentEmails { get; } = new();

    /// <summary>The names of the files in the upload folder.</summary>
    public IEnumerable<string> UploadedFileNames =>
        _uploads.EnumerateFiles("*", SearchOption.AllDirectories).Select(file => file.Name);

    public static string EmailFor(string role) => $"{role.ToLowerInvariant()}@example.com";

    public string PasswordFor(string role) => _passwords[role];

    /// <summary>A client that uses HTTPS, because the session cookie requires it.</summary>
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
        builder.UseSetting("RateLimits:LookupsPerMinute", $"{LookupsPerMinute}");
        builder.UseSetting("RateLimits:LeadsPerMinute", $"{LeadsPerMinute}");
        builder.UseSetting("RateLimits:RegistrationsPerMinute", $"{RegistrationsPerMinute}");
        builder.UseSetting("RateLimits:PasswordResetsPerMinute", $"{PasswordResetsPerMinute}");
        builder.UseSetting("RateLimits:QuotePdfsPerMinute", $"{QuotePdfsPerMinute}");
        builder.UseSetting("BackgroundJobs:Enabled", "false");
        builder.UseSetting("Site:BaseUrl", "https://shop.example");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<INotificationScheduler>();
            services.AddSingleton<INotificationScheduler>(Notifications);
            services.RemoveAll<IEmailSender>();
            services.AddSingleton<IEmailSender>(SentEmails);
            services.AddControllers().AddApplicationPart(typeof(ApiFixture).Assembly);
        });
    }
}
