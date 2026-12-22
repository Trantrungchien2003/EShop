using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Api.Controllers;

namespace Shop.Api.RateLimiting;

/// <summary>Configures per-IP rate limiting policies for sign-in, order placement and order lookups.</summary>
public static class RateLimitingExtensions
{
    public static IServiceCollection AddShopRateLimiting(
        this IServiceCollection services, IConfiguration configuration)
    {
        // Slows down guessing across many accounts and abusive order or lookup traffic per address.
        var signInsPerMinute = configuration.GetValue("SignIn:AttemptsPerMinute", 10);
        var changePasswordsPerMinute = configuration.GetValue("RateLimits:ChangePasswordPerMinute", 10);
        var ordersPerMinute = configuration.GetValue("RateLimits:OrdersPerMinute", 10);
        var lookupsPerMinute = configuration.GetValue("RateLimits:LookupsPerMinute", 10);
        var leadsPerMinute = configuration.GetValue("RateLimits:LeadsPerMinute", 5);

        return services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            AddPerAddressLimit(options, AuthController.SignInRateLimit, signInsPerMinute);
            AddPerAddressLimit(options, AuthController.ChangePasswordRateLimit, changePasswordsPerMinute);
            AddPerAddressLimit(options, OrdersController.PlaceOrderRateLimit, ordersPerMinute);
            AddPerAddressLimit(options, OrdersController.LookUpOrderRateLimit, lookupsPerMinute);
            AddPerAddressLimit(options, LeadsController.SubmitLeadRateLimit, leadsPerMinute);
        });
    }

    private static void AddPerAddressLimit(RateLimiterOptions options, string policyName, int permitLimit) =>
        options.AddPolicy(policyName, context => RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = permitLimit, Window = TimeSpan.FromMinutes(1) }));
}
