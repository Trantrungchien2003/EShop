using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Api.Authorization;
using Shop.Application.Customers;
using Shop.Application.Orders;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/orders")]
[AllowAnonymous]
public class OrdersController(OrderService orders, ICustomerAccountService customers) : ControllerBase
{
    public const string PlaceOrderRateLimit = "PlaceOrder";

    public const string LookUpOrderRateLimit = "OrderLookup";

    [HttpPost]
    [TypeFilter<ConfirmedCustomerFilter>]
    [EnableRateLimiting(PlaceOrderRateLimit)]
    public async Task<ActionResult<OrderTrackingDto>> PlaceAsync(
        [FromBody] PlaceOrderRequest request, CancellationToken cancellationToken)
    {
        var customerId = await customers.GetCurrentIdAsync() ?? throw new InvalidOperationException("Missing customer session.");
        var result = await orders.PlaceAsync(request, customerId, cancellationToken);
        return result.Created
            ? StatusCode(StatusCodes.Status201Created, result.Order)
            : Ok(result.Order);
    }

    [HttpPost("lookup")]
    [EnableRateLimiting(LookUpOrderRateLimit)]
    public async Task<ActionResult<OrderTrackingDto>> LookUpAsync(
        [FromBody] LookUpOrderRequest request, CancellationToken cancellationToken) =>
        await orders.LookUpAsync(request, cancellationToken) is { } order
            ? order
            : NotFound();
}
