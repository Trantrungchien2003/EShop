using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Categories;
using Shop.Application.Products;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/categories")]
[AllowAnonymous]
public class CategoriesController(ICatalogRepository catalog, CategoryMenuService menu) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<CatalogCategoryDto>> GetAllAsync(CancellationToken cancellationToken) =>
        catalog.GetCategoriesAsync(cancellationToken);

    [HttpGet("menu")]
    public Task<IReadOnlyList<CategoryMenuDto>> GetMenuAsync(
        [FromQuery] CategoryMenuQuery query, CancellationToken cancellationToken) =>
        menu.GetMenuAsync(query, cancellationToken);
}
