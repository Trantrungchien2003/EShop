using System.Security.Claims;

namespace Shop.Api.Security;

public static class DemoAccountsExtensions
{
    // What would lock the next visitor out of an account that several people use, or show them someone's details.
    private static readonly HashSet<string> _ownAccountPaths = new(StringComparer.OrdinalIgnoreCase)
    {
        "/api/auth/password",
        "/api/account/password",
        "/api/account/profile",
        "/api/account/delete",
    };

    /// <summary>
    /// Limits the accounts a public demo hands out: those in <c>Demo:SharedAccounts</c> cannot change or delete the
    /// account itself, and those in <c>Demo:ViewOnlyAccounts</c> cannot change anything in the admin area either.
    /// Comes after authorization, which decides whether the staff or the customer cookie counts. Without the
    /// settings nothing is added.
    /// </summary>
    public static IApplicationBuilder UseDemoAccounts(this IApplicationBuilder app, IConfiguration configuration)
    {
        var viewOnly = ReadEmails(configuration, "Demo:ViewOnlyAccounts");
        var shared = ReadEmails(configuration, "Demo:SharedAccounts");
        if (viewOnly.Count == 0 && shared.Count == 0)
        {
            return app;
        }

        return app.Use(async (context, next) =>
        {
            if (IsRefused(context, viewOnly, shared))
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return;
            }

            await next(context);
        });
    }

    private static bool IsRefused(HttpContext context, HashSet<string> viewOnly, HashSet<string> shared)
    {
        var request = context.Request;
        if (HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method)
            || context.User.FindFirstValue(ClaimTypes.Email) is not { } email)
        {
            return false;
        }

        var path = request.Path.Value?.TrimEnd('/') ?? string.Empty;
        return viewOnly.Contains(email)
            ? _ownAccountPaths.Contains(path) || request.Path.StartsWithSegments("/api/admin", StringComparison.OrdinalIgnoreCase)
            : shared.Contains(email) && _ownAccountPaths.Contains(path);
    }

    private static HashSet<string> ReadEmails(IConfiguration configuration, string key) =>
        new(configuration.GetSection(key).Get<string[]>() ?? [], StringComparer.OrdinalIgnoreCase);
}
