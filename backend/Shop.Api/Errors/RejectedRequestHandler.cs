using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Common;

namespace Shop.Api.Errors;

/// <summary>
/// Turns the exceptions for requests that cannot be saved into problem details that name the fields to change.
/// </summary>
public class RejectedRequestHandler(IProblemDetailsService problemDetails) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        ProblemDetails? problem = exception switch
        {
            InvalidValueException invalid => new()
            {
                Status = StatusCodes.Status400BadRequest,
                Extensions = { ["errors"] = invalid.Errors },
            },
            DuplicateValueException duplicate => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions = { ["fields"] = duplicate.Fields },
            },
            OutdatedVersionException => new() { Status = StatusCodes.Status412PreconditionFailed },
            _ => null,
        };
        if (problem is null)
        {
            return false;
        }

        problem.Title = exception.Message;
        httpContext.Response.StatusCode = problem.Status!.Value;
        return await problemDetails.TryWriteAsync(
            new ProblemDetailsContext { HttpContext = httpContext, ProblemDetails = problem });
    }
}
