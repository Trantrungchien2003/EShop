using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Shop.Application.Customers;

namespace Shop.Api.Authorization;

/// <summary>Check the customer cookie before model binding, even for an invalid order body.</summary>
public sealed class ConfirmedCustomerFilter(ICustomerAccountService customers) : IAsyncResourceFilter
{
    public async Task OnResourceExecutionAsync(ResourceExecutingContext context, ResourceExecutionDelegate next)
    {
        ArgumentNullException.ThrowIfNull(context);

        var customer = await customers.GetCurrentAsync();
        if (customer is not { EmailConfirmed: true })
        {
            var status = customer is null ? StatusCodes.Status401Unauthorized : StatusCodes.Status403Forbidden;
            var problem = new ProblemDetails
            {
                Status = status,
                Title = customer is null ? "Sign in to place an order." : "Confirm your email to place an order.",
                Extensions = { ["reason"] = customer is null ? "signInRequired" : "emailNotConfirmed" },
            };
            context.Result = new ObjectResult(problem) { StatusCode = status };
            return;
        }

        await next();
    }
}
