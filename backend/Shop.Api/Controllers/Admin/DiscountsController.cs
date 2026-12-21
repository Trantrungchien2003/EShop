using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Common;
using Shop.Application.Discounts;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/discounts")]
[StaffOnly(RoleNames.Administrator)]
public class DiscountsController(DiscountService discounts) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<DiscountDto>> SearchAsync(
        [FromQuery] DiscountQuery query, CancellationToken cancellationToken) =>
        discounts.SearchAsync(query, cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DiscountDto>> GetAsync(int id, CancellationToken cancellationToken) =>
        await discounts.GetAsync(id, cancellationToken) is { } discount ? discount : NotFound();

    [HttpPost]
    public async Task<ActionResult<int[]>> CreateAsync(
        CreateDiscountsRequest request, CancellationToken cancellationToken)
    {
        var ids = await discounts.CreateAsync(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, ids);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateAsync(
        int id, UpdateDiscountRequest request, CancellationToken cancellationToken) =>
        await discounts.UpdateAsync(id, request, cancellationToken) ? NoContent() : NotFound();

    [HttpPost("{id:int}/end")]
    public async Task<IActionResult> EndAsync(int id, CancellationToken cancellationToken) =>
        await discounts.EndAsync(id, cancellationToken) ? NoContent() : NotFound();

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken cancellationToken) =>
        await discounts.DeleteAsync(id, cancellationToken) ? NoContent() : NotFound();
}
