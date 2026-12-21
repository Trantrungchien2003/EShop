using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Common;
using Shop.Application.Products;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/products")]
[AllowAnonymous]
public class ProductsController(ICatalogRepository catalog) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<ProductCardDto>> SearchAsync(
        [FromQuery] CatalogQuery query, CancellationToken cancellationToken) =>
        catalog.SearchAsync(query, cancellationToken);

    [HttpGet("filters")]
    public Task<CatalogFiltersDto> GetFiltersAsync(
        [FromQuery] CatalogFiltersQuery query, CancellationToken cancellationToken) =>
        catalog.GetFiltersAsync(query, cancellationToken);
}
