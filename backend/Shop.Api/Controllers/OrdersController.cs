using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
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
    [EnableRateLimiting(PlaceOrderRateLimit)]
    public async Task<ActionResult<OrderTrackingDto>> PlaceAsync(
        [FromBody] PlaceOrderRequest request, CancellationToken cancellationToken)
    {
        // A signed-in customer finds the order in their account; guests track it with its code and phone number.
        var customerId = await customers.GetCurrentIdAsync();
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
