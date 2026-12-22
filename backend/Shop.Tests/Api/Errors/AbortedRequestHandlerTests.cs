using System.Data.Common;
using Microsoft.AspNetCore.Http;
using Shop.Api.Errors;

namespace Shop.Tests.Api.Errors;

public class AbortedRequestHandlerTests
{
    [Fact]
    public async Task EndsARequestTheBrowserGaveUpOnAsync()
    {
        using var aborted = new CancellationTokenSource();
        await aborted.CancelAsync();
        var context = new DefaultHttpContext { RequestAborted = aborted.Token };

        var handled = await new AbortedRequestHandler().TryHandleAsync(
            context, new CancelledCommandException(), CancellationToken.None);

        Assert.True(handled);
        Assert.Equal(StatusCodes.Status499ClientClosedRequest, context.Response.StatusCode);
    }

    [Fact]
    public async Task LeavesOtherFailuresToTheShopAsync()
    {
        var handler = new AbortedRequestHandler();
        var context = new DefaultHttpContext();

        Assert.False(await handler.TryHandleAsync(context, new CancelledCommandException(), CancellationToken.None));

        using var aborted = new CancellationTokenSource();
        await aborted.CancelAsync();
        context.RequestAborted = aborted.Token;

        Assert.False(await handler.TryHandleAsync(context, new InvalidOperationException(), CancellationToken.None));
    }

    private sealed class CancelledCommandException : DbException;
}
