using System.Data.Common;
using Microsoft.AspNetCore.Diagnostics;

namespace Shop.Api.Errors;

/// <summary>
/// Ends a request that the browser gave up on, for example when a customer leaves a page while it loads. The database
/// can report that cancellation as an error of its own, which would otherwise be logged as a failure of the shop.
/// </summary>
public class AbortedRequestHandler : IExceptionHandler
{
    public ValueTask<bool> TryHandleAsync(
        HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(httpContext);

        if (!httpContext.RequestAborted.IsCancellationRequested
            || exception is not (OperationCanceledException or IOException or DbException))
        {
            return ValueTask.FromResult(false);
        }

        if (!httpContext.Response.HasStarted)
        {
            httpContext.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
        }

        return ValueTask.FromResult(true);
    }
}
