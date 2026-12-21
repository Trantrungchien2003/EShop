using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Categories;
using Shop.Application.Products;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/categories")]
[AllowAnonymous]
public class CategoriesController(ICatalogRepository catalog) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<CatalogCategoryDto>> GetAllAsync(CancellationToken cancellationToken) =>
        catalog.GetCategoriesAsync(cancellationToken);
}
