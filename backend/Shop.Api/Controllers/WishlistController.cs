using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Customers;
using Shop.Application.Products;
using Shop.Application.Wishlists;
using Shop.Domain.Common;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/account/wishlist")]
[CustomerOnly]
public class WishlistController(ICustomerAccountService customers, WishlistService wishlist) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductCardDto>>> ListAsync(
        [FromQuery, EnumDataType(typeof(Language))] Language language = Language.Vi,
        CancellationToken cancellationToken = default) =>
        await customers.GetCurrentIdAsync() is { } customerId
            ? Ok(await wishlist.ListAsync(customerId, language, cancellationToken))
            : Unauthorized();

    [HttpGet("ids")]
    public async Task<ActionResult<int[]>> GetIdsAsync(CancellationToken cancellationToken) =>
        await customers.GetCurrentIdAsync() is { } customerId
            ? Ok(await wishlist.GetIdsAsync(customerId, cancellationToken))
            : Unauthorized();

    [HttpPut("{productId:int}")]
    public async Task<IActionResult> AddAsync(int productId, CancellationToken cancellationToken)
    {
        if (await customers.GetCurrentIdAsync() is not { } customerId)
        {
            return Unauthorized();
        }

        var result = await wishlist.AddAsync(customerId, productId, cancellationToken);
        return result switch
        {
            WishlistAddResult.Added => NoContent(),
            WishlistAddResult.ProductNotFound => NotFound(),
            WishlistAddResult.CustomerNotFound => Unauthorized(),
            _ => throw new InvalidOperationException($"Unexpected wishlist result: {result}"),
        };
    }

    [HttpDelete("{productId:int}")]
    public async Task<IActionResult> RemoveAsync(int productId, CancellationToken cancellationToken)
    {
        if (await customers.GetCurrentIdAsync() is not { } customerId)
        {
            return Unauthorized();
        }

        await wishlist.RemoveAsync(customerId, productId, cancellationToken);
        return NoContent();
    }
}
