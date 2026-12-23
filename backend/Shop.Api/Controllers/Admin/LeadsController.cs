using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Common;
using Shop.Application.Leads;
using Shop.Application.Orders;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/leads")]
[StaffOnly(RoleNames.Sales)]
public class LeadsController(LeadService leads, OrderService orders, IAdminDeletionService deletion) : ControllerBase
{
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct) =>
        await deletion.DeleteLeadAsync(id, ct) ? NoContent() : NotFound();

    [HttpGet]
    public Task<PagedResult<AdminLeadSummaryDto>> SearchAsync(
        [FromQuery] AdminLeadQuery query, CancellationToken cancellationToken) =>
        leads.SearchAsync(query, cancellationToken);

    [HttpGet("counts")]
    public Task<LeadCountsDto> GetCountsAsync(CancellationToken cancellationToken) =>
        leads.GetCountsAsync(cancellationToken);

    [HttpGet("assignees")]
    public Task<IReadOnlyList<StaffUserDto>> GetAssigneesAsync(CancellationToken cancellationToken) =>
        leads.GetAssigneesAsync(cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminLeadDetailDto>> GetAsync(
        int id, CancellationToken cancellationToken) =>
        await leads.GetDetailAsync(id, cancellationToken) is { } lead ? lead : NotFound();

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateAsync(
        int id, [FromBody] UpdateLeadRequest request, CancellationToken cancellationToken) =>
        await leads.UpdateAsync(id, request, cancellationToken) ? NoContent() : NotFound();

    [HttpPost("{id:int}/order")]
    public async Task<ActionResult<CreatedOrderDto>> CreateOrderAsync(
        int id, [FromBody] CreateOrderFromLeadRequest request, CancellationToken cancellationToken)
    {
        var result = await orders.CreateFromLeadAsync(id, request, User.GetUserId(), cancellationToken);
        if (result is null)
        {
            return NotFound();
        }

        return result.Created
            ? Created($"/api/admin/orders/{result.Order.Id}", result.Order)
            : Ok(result.Order);
    }
}
