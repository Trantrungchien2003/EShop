using Microsoft.AspNetCore.Mvc;
using Shop.Application.Common;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/customer-accounts")]
public class CustomerAccountsController(ICustomerAccountAdminService accounts) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<CustomerAccountRow>> ListAsync(string? search, string? status, int? page, int? pageSize, CancellationToken ct) =>
        accounts.ListAsync(search, status, page ?? 1, pageSize ?? 20, ct);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CustomerAccountDetail>> GetAsync(int id, CancellationToken ct) =>
        await accounts.GetAsync(id, ct) is { } detail ? Ok(detail) : NotFound();

    [HttpPut("{id:int}")]
    public async Task<ActionResult<CustomerAccountDetail>> UpdateAsync(int id, EditCustomerRequest request, CancellationToken ct) =>
        await accounts.UpdateAsync(id, request, ct) is { } detail ? Ok(detail) : NotFound();

    [HttpPost("{id:int}/lock")]
    public async Task<IActionResult> LockAsync(int id, CancellationToken ct) =>
        await accounts.SetLockAsync(id, true, ct) ? NoContent() : NotFound();

    [HttpPost("{id:int}/unlock")]
    public async Task<IActionResult> UnlockAsync(int id, CancellationToken ct) =>
        await accounts.SetLockAsync(id, false, ct) ? NoContent() : NotFound();

    [HttpPost("{id:int}/reset-link")]
    public async Task<IActionResult> ResetLinkAsync(int id, ResetLinkRequest request, CancellationToken ct) =>
        await accounts.ResetLinkAsync(id, request, ct) ? NoContent() : NotFound();

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct) =>
        await accounts.DeleteAsync(id, ct) ? NoContent() : NotFound();
}
