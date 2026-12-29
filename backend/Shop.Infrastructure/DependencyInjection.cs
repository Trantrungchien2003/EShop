using Hangfire;
using Hangfire.SqlServer;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Shop.Application.Articles;
using Shop.Application.Banners;
using Shop.Application.Brands;
using Shop.Application.Categories;
using Shop.Application.Chats;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Application.DiscountCodes;
using Shop.Application.Discounts;
using Shop.Application.Files;
using Shop.Application.Leads;
using Shop.Application.Notifications;
using Shop.Application.Orders;
using Shop.Application.Payments;
using Shop.Application.ProductImports;
using Shop.Application.Products;
using Shop.Application.Questions;
using Shop.Application.Quotes;
using Shop.Application.Repairs;
using Shop.Application.Reports;
using Shop.Application.Reviews;
using Shop.Application.Stock;
using Shop.Application.Stores;
using Shop.Application.Users;
using Shop.Application.Wishlists;
using Shop.Infrastructure.Chats;
using Shop.Infrastructure.Files;
using Shop.Infrastructure.Notifications;
using Shop.Infrastructure.Payments;
using Shop.Infrastructure.Persistence;
using Shop.Infrastructure.Persistence.Repositories;
using Shop.Infrastructure.Persistence.Seeding;
using Shop.Infrastructure.ProductImports;
using Shop.Infrastructure.Quotes;
using Shop.Infrastructure.Users;

namespace Shop.Infrastructure;

public static class DependencyInjection
{
    // SQL Server 2025, needed for the json column type.
    public const int SqlServerCompatibilityLevel = 170;

    /// <param name="contentRootPath">Where relative paths in the settings start.</param>
    /// <param name="enableBackgroundJobs">False for CLI actions so Hangfire never starts outside the web API.</param>
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration,
        string contentRootPath,
        bool enableBackgroundJobs = true)
    {
        var connectionString = configuration.GetConnectionString("ShopDatabase")
            ?? throw new InvalidOperationException("The connection string 'ShopDatabase' is not configured.");

        var uploadsPath = configuration["FileStorage:RootPath"]
            ?? throw new InvalidOperationException("The folder 'FileStorage:RootPath' is not configured.");

        services.AddDbContext<ShopDbContext>(options => options.UseSqlServer(
            connectionString,
            sqlServer => sqlServer.UseCompatibilityLevel(SqlServerCompatibilityLevel)));
        services.AddSingleton(TimeProvider.System);
        services.AddSessionKeys(configuration, contentRootPath);
        services.AddSingleton<IFileStorage>(provider => new LocalFileStorage(
            Path.GetFullPath(uploadsPath, contentRootPath),
            provider.GetRequiredService<ILogger<LocalFileStorage>>()));
        services.AddScoped<IBrandRepository, BrandRepository>();
        services.AddScoped<ICatalogRepository, CatalogRepository>();
        services.AddScoped<IArticleRepository, ArticleRepository>();
        services.AddScoped<IBannerRepository, BannerRepository>();
        services.AddScoped<ICategoryRepository, CategoryRepository>();
        services.AddScoped<IDiscountCodeRepository, DiscountCodeRepository>();
        services.AddScoped<IChatRepository, ChatRepository>();
        services.Configure<AiOptions>(configuration.GetSection(AiOptions.SectionName));
        services.AddSingleton<IChatClientProvider, AiChatClientProvider>();
        services.AddSingleton<IProductDescriptionModel, ProductDescriptionModel>();
        services.AddScoped<IDiscountRepository, DiscountRepository>();
        services.AddScoped<ILeadRepository, LeadRepository>();
        services.AddScoped<IRepairRepository, RepairRepository>();
        services.AddScoped<IOrderRepository, OrderRepository>();
        services.AddScoped<IOnlinePaymentRepository, OnlinePaymentRepository>();
        services.Configure<VnPayOptions>(configuration.GetSection(VnPayOptions.SectionName));
        services.AddSingleton<IVnPayGateway, VnPayGateway>();
        services.AddSingleton<IProductImportFile, ProductImportFile>();
        services.AddScoped<IProductRepository, ProductRepository>();
        services.AddScoped<IReportRepository, ReportRepository>();
        services.AddSingleton<IQuotePdfRenderer, MigraDocQuotePdfRenderer>();
        services.AddScoped<ISerialRepository, SerialRepository>();
        services.AddScoped<IStockRepository, StockRepository>();
        services.AddScoped<IStoreSettingsRepository, StoreSettingsRepository>();
        services.AddScoped<IUserLookupRepository, UserLookupRepository>();
        services.AddScoped<ICustomerRepository, CustomerRepository>();
        services.AddScoped<IQuestionRepository, QuestionRepository>();
        services.AddScoped<IReviewRepository, ReviewRepository>();
        services.AddScoped<IWishlistRepository, WishlistRepository>();
        services.AddScoped<SampleDataSeeder>();

        services.AddNotifications(configuration, connectionString, enableBackgroundJobs);
        return services.AddUsers();
    }

    /// <summary>Adds the sample products when the catalog is empty. For development only.</summary>
    /// <returns>The number of products added.</returns>
    public static async Task<int> SeedSampleDataAsync(this IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<SampleDataSeeder>().SeedAsync();
    }

    /// <summary>Creates a staff account, or resets an existing one.</summary>
    /// <returns>The new password.</returns>
    public static async Task<string> SetUpStaffAccountAsync(this IServiceProvider services, string email, string role)
    {
        await using var scope = services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<StaffAccountManager>().SetUpAsync(email, role);
    }

    /// <summary>Confirms an existing customer's email from the shop command line.</summary>
    public static async Task<bool> ConfirmCustomerEmailAsync(this IServiceProvider services, string email)
    {
        await using var scope = services.CreateAsyncScope();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var user = await manager.FindByEmailAsync(email.Trim());
        if (user is null || (await manager.GetRolesAsync(user)).Count > 0)
        {
            return false;
        }

        if (user.EmailConfirmed)
        {
            return true;
        }

        user.EmailConfirmed = true;
        return (await manager.UpdateAsync(user)).Succeeded;
    }

    /// <summary>
    /// Keeps the keys that sign cookies and emailed links in a folder, for hosts that forget them at every restart.
    /// Without the setting, ASP.NET Core picks the place itself.
    /// </summary>
    private static void AddSessionKeys(
        this IServiceCollection services, IConfiguration configuration, string contentRootPath)
    {
        var keysPath = configuration["DataProtection:KeysPath"];
        if (string.IsNullOrWhiteSpace(keysPath))
        {
            return;
        }

        // The name is fixed because the default is the program's folder, which a new deployment may change.
        services.AddDataProtection()
            .SetApplicationName("Shop")
            .PersistKeysToFileSystem(new DirectoryInfo(Path.GetFullPath(keysPath, contentRootPath)));
    }

    private static void AddNotifications(
        this IServiceCollection services,
        IConfiguration configuration,
        string connectionString,
        bool enableBackgroundJobs)
    {
        services.Configure<EmailOptions>(configuration.GetSection(EmailOptions.SectionName));
        services.Configure<SiteOptions>(configuration.GetSection(SiteOptions.SectionName));
        services.AddScoped<IEmailSender, SmtpEmailSender>();
        services.AddScoped<INotificationLogger, NotificationLogger>();
        services.AddScoped<NotificationJobs>();

        var startBackgroundJobs = enableBackgroundJobs
            && !EF.IsDesignTime
            && configuration.GetValue("BackgroundJobs:Enabled", true);
        if (startBackgroundJobs)
        {
            services.AddHangfire(hangfire => hangfire
                .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
                .UseSimpleAssemblyNameTypeSerializer()
                .UseRecommendedSerializerSettings()
                .UseSqlServerStorage(
                    connectionString,
                    new SqlServerStorageOptions
                    {
                        SchemaName = "Hangfire",
                        PrepareSchemaIfNecessary = true,
                    }));
            services.AddHangfireServer();
            services.AddHostedService<LowStockSchedule>();
            services.AddScoped<INotificationScheduler, HangfireNotificationScheduler>();
        }
        else
        {
            services.AddSingleton<INotificationScheduler, NullNotificationScheduler>();
        }
    }

    private static IServiceCollection AddUsers(this IServiceCollection services)
    {
        // Also registers the two-factor cookies: Identity clears them when it ends a session.
        services.AddAuthentication(IdentityConstants.ApplicationScheme)
            .AddIdentityCookies(cookies => cookies.ApplicationCookie!.Configure(ConfigureStaffCookie));

        // Customers have their own cookie, which only the endpoints for customers read.
        services.AddAuthentication()
            .AddCookie(CustomerAuthentication.Scheme, ConfigureCustomerCookie);
        services.AddIdentityCore<User>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Tokens.EmailConfirmationTokenProvider = nameof(EmailConfirmationTokenProvider);

                // Length protects better than required symbols, which lead to predictable passwords.
                options.Password.RequiredLength = 12;
                options.Password.RequireDigit = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireNonAlphanumeric = false;

                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            })
            .AddRoles<IdentityRole<int>>()
            .AddEntityFrameworkStores<ShopDbContext>()
            .AddSignInManager()
            .AddDefaultTokenProviders()
            .AddTokenProvider<EmailConfirmationTokenProvider>(nameof(EmailConfirmationTokenProvider));

        services.Configure<DataProtectionTokenProviderOptions>(nameof(EmailConfirmationTokenProvider), options =>
        {
            options.Name = nameof(EmailConfirmationTokenProvider);
            options.TokenLifespan = CustomerAccountService.ConfirmationLinkLifetime;
        });

        // How long a changed password or role can keep an old session alive.
        services.Configure<SecurityStampValidatorOptions>(
            options => options.ValidationInterval = TimeSpan.FromMinutes(1));
        services.Configure<DataProtectionTokenProviderOptions>(
            options => options.TokenLifespan = CustomerAccountService.ResetLinkLifetime);

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IAdminDeletionService, AdminDeletionService>();
        services.AddScoped<CustomerAccountService>();
        services.AddScoped<ICustomerAccountService>(provider => provider.GetRequiredService<CustomerAccountService>());
        services.AddScoped<ICustomerAccountAdminService, CustomerAccountAdminService>();
        services.AddScoped<IResellerService, ResellerService>();
        services.AddScoped<IStaffAccountService, StaffAccountService>();
        services.AddScoped<StaffAccountManager>();
        return services;
    }

    private static void ConfigureStaffCookie(CookieAuthenticationOptions options) =>
        ConfigureCookie(options, "EShop.Session", TimeSpan.FromHours(8), StaffSessionValidator.ValidatePrincipalAsync);

    // Shoppers expect to stay signed in, like on other shops; "Remember me" decides whether the cookie outlives
    // the browser.
    private static void ConfigureCustomerCookie(CookieAuthenticationOptions options) =>
        ConfigureCookie(options, "EShop.Customer", TimeSpan.FromDays(30), CustomerSessionValidator.ValidatePrincipalAsync);

    private static void ConfigureCookie(
        CookieAuthenticationOptions options,
        string name,
        TimeSpan lifetime,
        Func<CookieValidatePrincipalContext, Task> validatePrincipal)
    {
        options.Cookie.Name = name;
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;

        // Lax stops other sites from sending the cookie with a POST, PUT or DELETE, so GET must never change data.
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.ExpireTimeSpan = lifetime;
        options.SlidingExpiration = true;
        options.Events = new CookieAuthenticationEvents
        {
            OnValidatePrincipal = validatePrincipal,

            // The API has no pages to redirect to.
            OnRedirectToLogin = context => SetStatus(context, StatusCodes.Status401Unauthorized),
            OnRedirectToAccessDenied = context => SetStatus(context, StatusCodes.Status403Forbidden),
        };
    }

    private static Task SetStatus(RedirectContext<CookieAuthenticationOptions> context, int statusCode)
    {
        context.Response.StatusCode = statusCode;
        return Task.CompletedTask;
    }
}
