using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Shop.Api.Errors;
using Shop.Api.RateLimiting;
using Shop.Api.Security;
using Shop.Application;
using Shop.Application.Customers;
using Shop.Application.Users;
using Shop.Infrastructure;
using Shop.Infrastructure.Chats.Checks;

var builder = WebApplication.CreateBuilder(args);

// Enums are text both ways, for example "unchanged"; a number is refused. The second call is for the OpenAPI document.
var enumConverter = new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false);
builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(enumConverter))
    .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = InvalidModelResponse.Create);
builder.Services.ConfigureHttpJsonOptions(options => options.SerializerOptions.Converters.Add(enumConverter));
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<AbortedRequestHandler>();
builder.Services.AddExceptionHandler<RejectedRequestHandler>();
builder.Services.AddHealthChecks();
builder.Services.AddOpenApi();
builder.Services.AddApplication();
var isCommandLineAction = args is ["seed" or "staff-account" or "confirm-customer-email" or "chat-check", ..];
ChatCheckDatabase? chatCheck = null;
if (args is ["chat-check", .. var checkArgs])
{
    if (!builder.Environment.IsDevelopment())
    {
        throw new InvalidOperationException("Chat checks are only for the Development environment.");
    }

    try
    {
        chatCheck = new(checkArgs, builder.Configuration.GetConnectionString("ShopDatabase"), DateTime.Now);
        builder.Configuration["ConnectionStrings:ShopDatabase"] = chatCheck.ConnectionString;
    }
    catch (Exception exception) when (exception is ArgumentException or IOException or UnauthorizedAccessException)
    {
        Console.Error.WriteLine(exception.Message);
        Environment.ExitCode = 1;
        return;
    }

    builder.Logging.AddFilter(null, LogLevel.Warning);
    builder.Logging.AddFilter("Microsoft.EntityFrameworkCore", LogLevel.Warning);
}

builder.Services.AddInfrastructure(
    builder.Configuration, builder.Environment.ContentRootPath, enableBackgroundJobs: !isCommandLineAction);

// An endpoint without its own rule is for administrators only, so a forgotten attribute never opens it.
// Customer endpoints read only the customer cookie, so a staff session never counts as a customer and the other
// way round.
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireRole(RoleNames.Administrator).Build())
    .AddPolicy(CustomerAuthentication.Policy, policy => policy
        .AddAuthenticationSchemes(CustomerAuthentication.Scheme)
        .RequireAuthenticatedUser());

builder.Services.AddShopRateLimiting(builder.Configuration);

// Browsers reach the API through Next.js, so the visitor's address and HTTPS are only known from headers.
// Only a proxy on this machine is trusted. There is no redirect to HTTPS here: the public web server does that.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);

var app = builder.Build();

switch (args)
{
    case ["chat-check", ..]:
        Environment.ExitCode = await chatCheck!.RunAsync(app.Services, Console.Out);
        return;
    case ["seed", ..] when !app.Environment.IsDevelopment():
        throw new InvalidOperationException("Sample data is only for the Development environment.");
    case ["seed", ..]:
        Console.WriteLine($"Sample products added: {await app.Services.SeedSampleDataAsync()}");
        return;
    case ["confirm-customer-email", var address] when await app.Services.ConfirmCustomerEmailAsync(address):
        Console.WriteLine("Customer email confirmed.");
        return;
    case ["confirm-customer-email", ..]:
        Console.Error.WriteLine("Could not confirm email. Supply the email of an existing customer account.");
        Environment.ExitCode = 1;
        return;
    case ["staff-account", var email, var role, ..]:
        Console.WriteLine($"Password for {email}: {await app.Services.SetUpStaffAccountAsync(email, role)}");
        return;
}

app.UseForwardedHeaders();
app.UseSecurityHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.UseDemoAccounts(app.Configuration);

app.MapControllers();
app.MapHealthChecks("/health").AllowAnonymous();
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

await app.RunAsync();
