using Microsoft.AspNetCore.Mvc;
using Shop.Application.DiscountCodes;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/discount-codes")]
public class DiscountCodesController(DiscountCodeService codes) : ControllerBase
{
    [HttpGet]
    public Task<DiscountCodePage> ListAsync(string? search, string? status, int? page, CancellationToken cancellationToken) =>
        codes.ListAsync(search, status, page ?? 1, cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DiscountCodeDetail>> GetAsync(int id, CancellationToken cancellationToken) =>
        await codes.GetAsync(id, cancellationToken) is { } code ? code : NotFound();

    [HttpPost]
    public async Task<IActionResult> CreateAsync(SaveDiscountCodeRequest request, CancellationToken cancellationToken)
    {
        var id = await codes.SaveAsync(null, request, cancellationToken);
        return Created($"/api/admin/discount-codes/{id}", new { id });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateAsync(int id, SaveDiscountCodeRequest request, CancellationToken cancellationToken) =>
        await codes.SaveAsync(id, request, cancellationToken) == null ? NotFound() : NoContent();

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken cancellationToken) =>
        await codes.DeleteAsync(id, cancellationToken) switch
        {
            null => NotFound(),
            false => Conflict(new { reason = "inUse" }),
            true => NoContent()
        };
}
