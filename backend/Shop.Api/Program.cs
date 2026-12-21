using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Shop.Api.Controllers;
using Shop.Api.Errors;
using Shop.Application;
using Shop.Application.Users;
using Shop.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// Enums are written as text, for example "unchanged". The second call is for the OpenAPI document.
var enumConverter = new JsonStringEnumConverter(JsonNamingPolicy.CamelCase);
builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(enumConverter))
    .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = InvalidModelResponse.Create);
builder.Services.ConfigureHttpJsonOptions(options => options.SerializerOptions.Converters.Add(enumConverter));
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<RejectedRequestHandler>();
builder.Services.AddHealthChecks();
builder.Services.AddOpenApi();
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment.ContentRootPath);

// An endpoint without its own rule is for administrators only, so a forgotten attribute never opens it.
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireRole(RoleNames.Administrator).Build());

// Slows down guessing across many accounts. Each account also locks after repeated failures.
var signInsPerMinute = builder.Configuration.GetValue("SignIn:AttemptsPerMinute", 10);
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(AuthController.SignInRateLimit, context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = signInsPerMinute, Window = TimeSpan.FromMinutes(1) }));
});

// Browsers reach the API through Next.js, so the visitor's address and HTTPS are only known from headers.
// Only a proxy on this machine is trusted. There is no redirect to HTTPS here: the public web server does that.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);

var app = builder.Build();

switch (args)
{
    case ["seed", ..] when !app.Environment.IsDevelopment():
        throw new InvalidOperationException("Sample data is only for the Development environment.");
    case ["seed", ..]:
        Console.WriteLine($"Sample products added: {await app.Services.SeedSampleDataAsync()}");
        return;
    case ["staff-account", var email, var role, ..]:
        Console.WriteLine($"Password for {email}: {await app.Services.SetUpStaffAccountAsync(email, role)}");
        return;
}

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health").AllowAnonymous();
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

await app.RunAsync();
