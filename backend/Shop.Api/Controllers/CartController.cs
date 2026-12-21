using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Carts;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/cart")]
[AllowAnonymous]
public class CartController(CartService cart) : ControllerBase
{
    [HttpPost("summary")]
    public Task<CartSummaryDto> GetSummaryAsync(
        [FromBody] CartSummaryRequest request, CancellationToken cancellationToken) =>
        cart.GetSummaryAsync(request, cancellationToken);
}
