using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/categories")]
[StaffOnly(RoleNames.Administrator)]
public class CategoriesController(CategoryService categories, IAdminDeletionService deletion) : ControllerBase
{
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct) =>
        await deletion.DeleteCategoryAsync(id, ct) ? NoContent() : NotFound();

    [HttpGet]
    public Task<IReadOnlyList<CategoryDto>> GetAllAsync(CancellationToken cancellationToken) =>
        categories.GetAllAsync(cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CategoryDto>> GetAsync(int id, CancellationToken cancellationToken) =>
        await categories.GetAsync(id, cancellationToken) is { } category ? category : NotFound();

    [HttpPost]
    public async Task<ActionResult<CategoryDto>> CreateAsync(
        SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        var category = await categories.CreateAsync(request, cancellationToken);
        return Created($"/api/admin/categories/{category.Id}", category);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<CategoryDto>> UpdateAsync(
        int id, SaveCategoryRequest request, CancellationToken cancellationToken) =>
        await categories.UpdateAsync(id, request, cancellationToken) is { } category ? category : NotFound();
}
