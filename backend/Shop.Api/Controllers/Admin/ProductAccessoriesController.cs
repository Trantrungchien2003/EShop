using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Products;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/products/{productId:int}/accessories")]
[StaffOnly(RoleNames.Administrator)]
public class ProductAccessoriesController(ProductAccessoryService accessories) : ControllerBase
{
    [HttpPut]
    public async Task<ActionResult<IReadOnlyList<ProductAccessoryDto>>> SetAsync(
        int productId, SetAccessoriesRequest request, CancellationToken cancellationToken) =>
        await accessories.SetAsync(productId, request.AccessoryIds, cancellationToken) is { } items
            ? Ok(items)
            : NotFound();
}
