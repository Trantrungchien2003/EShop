using Microsoft.AspNetCore.Authorization;
using Shop.Application.Customers;

namespace Shop.Api.Authorization;

/// <summary>For signed-in customers, through the customer cookie. A staff session does not count here.</summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class CustomerOnlyAttribute : AuthorizeAttribute
{
    public CustomerOnlyAttribute()
        : base(CustomerAuthentication.Policy)
    {
    }
}
