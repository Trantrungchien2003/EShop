using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/staff")]
[StaffOnly(RoleNames.Administrator)]
public class StaffController(IStaffAccountService staffAccounts) : ControllerBase
{
    [HttpPut("{id:int}/email")]
    public async Task<IActionResult> ChangeEmailAsync(int id, ChangeStaffEmailRequest request, CancellationToken ct) =>
        await staffAccounts.ChangeEmailAsync(id, request, ct) ? NoContent() : NotFound();

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct) =>
        await staffAccounts.DeleteAsync(id, User.GetUserId(), ct) ? NoContent() : NotFound();

    [HttpGet]
    public Task<IReadOnlyList<StaffAccountDto>> GetAllAsync(CancellationToken cancellationToken) =>
        staffAccounts.GetAllAsync(User.GetUserId(), cancellationToken);

    [HttpPost]
    public async Task<ActionResult<CreatedStaffAccountDto>> CreateAsync(
        CreateStaffAccountRequest request, CancellationToken cancellationToken)
    {
        var created = await staffAccounts.CreateAsync(request, cancellationToken);
        return Created($"/api/admin/staff/{created.Id}", created);
    }

    [HttpPut("{id:int}/role")]
    public async Task<IActionResult> ChangeRoleAsync(
        int id, ChangeStaffRoleRequest request, CancellationToken cancellationToken) =>
        await staffAccounts.ChangeRoleAsync(id, request, User.GetUserId(), cancellationToken)
            ? NoContent()
            : NotFound();

    [HttpPost("{id:int}/lock")]
    public async Task<IActionResult> LockAsync(int id, CancellationToken cancellationToken) =>
        await staffAccounts.LockAsync(id, User.GetUserId(), cancellationToken)
            ? NoContent()
            : NotFound();

    [HttpPost("{id:int}/unlock")]
    public async Task<IActionResult> UnlockAsync(int id, CancellationToken cancellationToken) =>
        await staffAccounts.UnlockAsync(id, cancellationToken)
            ? NoContent()
            : NotFound();

    [HttpPost("{id:int}/reset-password")]
    public async Task<ActionResult<ResetPasswordDto>> ResetPasswordAsync(
        int id, CancellationToken cancellationToken) =>
        await staffAccounts.ResetPasswordAsync(id, cancellationToken) is { } reset
            ? Ok(reset)
            : NotFound();
}
