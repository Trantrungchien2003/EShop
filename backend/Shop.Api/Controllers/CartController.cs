using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Application.Carts;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/cart")]
[AllowAnonymous]
public class CartController(CartService cart) : ControllerBase
{
    public const string SummaryRateLimit = "CartSummary";

    [HttpPost("summary")]
    [EnableRateLimiting(SummaryRateLimit)]
    public Task<CartSummaryDto> GetSummaryAsync(
        [FromBody] CartSummaryRequest request, CancellationToken cancellationToken) =>
        cart.GetSummaryAsync(request, cancellationToken);
}
