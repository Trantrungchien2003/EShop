using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/products")]
[StaffOnly(RoleNames.Administrator)]
public class ProductsController(ProductService products, IAdminDeletionService deletion) : ControllerBase
{
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct) =>
        await deletion.DeleteProductAsync(id, ct) ? NoContent() : NotFound();

    [HttpGet]
    public Task<PagedResult<ProductSummaryDto>> SearchAsync(
        [FromQuery] ProductQuery query, CancellationToken cancellationToken) =>
        products.SearchAsync(query, cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> GetAsync(int id, CancellationToken cancellationToken) =>
        await products.GetAsync(id, cancellationToken) is { } product ? product : NotFound();

    [HttpPost]
    public async Task<ActionResult<ProductDto>> CreateAsync(
        SaveProductRequest request, CancellationToken cancellationToken)
    {
        var product = await products.CreateAsync(request, User.GetUserId(), cancellationToken);
        return Created($"/api/admin/products/{product.Id}", product);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ProductDto>> UpdateAsync(
        int id, SaveProductRequest request, CancellationToken cancellationToken) =>
        await products.UpdateAsync(id, request, User.GetUserId(), cancellationToken) is { } product ? product : NotFound();
}
