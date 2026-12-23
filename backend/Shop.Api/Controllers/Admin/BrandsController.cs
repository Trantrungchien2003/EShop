using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Brands;
using Shop.Application.Common;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/brands")]
[StaffOnly(RoleNames.Administrator)]
public class BrandsController(BrandService brands, IAdminDeletionService deletion) : ControllerBase
{
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct) =>
        await deletion.DeleteBrandAsync(id, ct) ? NoContent() : NotFound();

    [HttpGet]
    public Task<IReadOnlyList<BrandDto>> GetAllAsync(CancellationToken cancellationToken) =>
        brands.GetAllAsync(cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<BrandDto>> GetAsync(int id, CancellationToken cancellationToken) =>
        await brands.GetAsync(id, cancellationToken) is { } brand ? brand : NotFound();

    [HttpPost]
    public async Task<ActionResult<BrandDto>> CreateAsync(
        SaveBrandRequest request, CancellationToken cancellationToken)
    {
        var brand = await brands.CreateAsync(request, cancellationToken);
        return Created($"/api/admin/brands/{brand.Id}", brand);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<BrandDto>> UpdateAsync(
        int id, SaveBrandRequest request, CancellationToken cancellationToken) =>
        await brands.UpdateAsync(id, request, cancellationToken) is { } brand ? brand : NotFound();
}
