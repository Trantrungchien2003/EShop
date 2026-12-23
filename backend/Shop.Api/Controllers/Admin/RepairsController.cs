using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Repairs;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/repairs")]
[StaffOnly(RoleNames.Sales, RoleNames.Warehouse)]
public class RepairsController(AdminRepairService repairs) : ControllerBase
{
    [HttpGet]
    public Task<AdminRepairListDto> SearchAsync(
        [FromQuery] AdminRepairQuery query, CancellationToken cancellationToken) =>
        repairs.SearchAsync(query, cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminRepairDetailDto>> GetAsync(int id, CancellationToken cancellationToken) =>
        await repairs.GetDetailAsync(id, cancellationToken) is { } ticket ? ticket : NotFound();

    [HttpPost("{id:int}/status")]
    public async Task<IActionResult> ChangeStatusAsync(
        int id, [FromBody] ChangeRepairStatusRequest request, CancellationToken cancellationToken) =>
        await repairs.ChangeStatusAsync(id, request, User.GetUserId(), cancellationToken) ? NoContent() : NotFound();

    [HttpPut("{id:int}/note")]
    public async Task<IActionResult> UpdateNoteAsync(
        int id, [FromBody] UpdateRepairNoteRequest request, CancellationToken cancellationToken) =>
        await repairs.UpdateNoteAsync(id, request, cancellationToken) ? NoContent() : NotFound();
}
