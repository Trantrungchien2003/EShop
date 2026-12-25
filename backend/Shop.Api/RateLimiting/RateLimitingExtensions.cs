using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Api.Controllers;

namespace Shop.Api.RateLimiting;

/// <summary>Configures per-IP rate limiting policies for the public forms that sign in, save or look something up.</summary>
public static class RateLimitingExtensions
{
    public static IServiceCollection AddShopRateLimiting(
        this IServiceCollection services, IConfiguration configuration)
    {
        // Slows down guessing across many accounts and abusive order or lookup traffic per address.
        var signInsPerMinute = configuration.GetValue("SignIn:AttemptsPerMinute", 10);
        var changePasswordsPerMinute = configuration.GetValue("RateLimits:ChangePasswordPerMinute", 10);
        var summariesPerMinute = configuration.GetValue("RateLimits:CartSummariesPerMinute", 60);
        var ordersPerMinute = configuration.GetValue("RateLimits:OrdersPerMinute", 10);
        var lookupsPerMinute = configuration.GetValue("RateLimits:LookupsPerMinute", 10);
        var warrantyLookupsPerMinute = configuration.GetValue("RateLimits:WarrantyLookupsPerMinute", 10);
        var leadsPerMinute = configuration.GetValue("RateLimits:LeadsPerMinute", 5);
        var repairsPerMinute = configuration.GetValue("RateLimits:RepairsPerMinute", 5);
        var registrationsPerMinute = configuration.GetValue("RateLimits:RegistrationsPerMinute", 5);
        var passwordResetsPerMinute = configuration.GetValue("RateLimits:PasswordResetsPerMinute", 5);
        var emailConfirmationsPerMinute = configuration.GetValue("RateLimits:EmailConfirmationsPerMinute", 5);
        var quotePdfsPerMinute = configuration.GetValue("RateLimits:QuotePdfsPerMinute", 10);
        var chatMessagesPerMinute = configuration.GetValue("RateLimits:ChatMessagesPerMinute", 10);
        var paymentsPerMinute = configuration.GetValue("RateLimits:PaymentsPerMinute", 10);

        return services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            AddPerAddressLimit(options, AuthController.SignInRateLimit, signInsPerMinute);
            AddPerAddressLimit(options, AuthController.ChangePasswordRateLimit, changePasswordsPerMinute);
            AddPerAddressLimit(options, QuestionsController.SubmitRateLimit, configuration.GetValue("RateLimits:QuestionsPerMinute", 3));
            AddPerAddressLimit(options, CustomerReviewsController.SubmitRateLimit, configuration.GetValue("RateLimits:ReviewsPerMinute", 5));
            AddPerAddressLimit(options, CartController.SummaryRateLimit, summariesPerMinute);
            AddPerAddressLimit(options, OrdersController.PlaceOrderRateLimit, ordersPerMinute);
            AddPerAddressLimit(options, OrdersController.LookUpOrderRateLimit, lookupsPerMinute);
            AddPerAddressLimit(options, WarrantyController.LookupRateLimit, warrantyLookupsPerMinute);
            AddPerAddressLimit(options, LeadsController.SubmitLeadRateLimit, leadsPerMinute);
            AddPerAddressLimit(options, RepairsController.SubmitRateLimit, repairsPerMinute);
            AddPerAddressLimit(options, RepairsController.LookupRateLimit, lookupsPerMinute);
            AddPerAddressLimit(options, AccountController.RegisterRateLimit, registrationsPerMinute);
            AddPerAddressLimit(options, AccountController.PasswordResetRateLimit, passwordResetsPerMinute);
            AddPerAddressLimit(options, AccountController.EmailConfirmationRateLimit, emailConfirmationsPerMinute);
            AddPerAddressLimit(options, QuotesController.QuotePdfRateLimit, quotePdfsPerMinute);
            AddPerAddressLimit(options, Controllers.Admin.ProductsController.DraftRateLimit, configuration.GetValue("RateLimits:DescriptionDraftsPerMinute", 10));
            AddPerAddressLimit(options, ChatController.ChatRateLimit, chatMessagesPerMinute);
            AddPerAddressLimit(options, PaymentsController.PaymentRateLimit, paymentsPerMinute);
        });
    }

    private static void AddPerAddressLimit(RateLimiterOptions options, string policyName, int permitLimit) =>
        options.AddPolicy(policyName, context => RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = permitLimit, Window = TimeSpan.FromMinutes(1) }));
}
