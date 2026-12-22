namespace Shop.Api.Security;

public static class SecurityHeadersExtensions
{
    /// <summary>
    /// Adds the headers Next.js cannot add to the answers it forwards from the API: no framing and no content
    /// sniffing, which matters for uploaded files. Pages get theirs from frontend/lib/security-headers.ts.
    /// </summary>
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) =>
        app.Use(async (context, next) =>
        {
            var headers = context.Response.Headers;
            headers.XContentTypeOptions = "nosniff";
            headers.XFrameOptions = "DENY";
            headers.ContentSecurityPolicy = "frame-ancestors 'none'; object-src 'none'";
            headers["Referrer-Policy"] = "no-referrer";
            await next(context);
        });
}
