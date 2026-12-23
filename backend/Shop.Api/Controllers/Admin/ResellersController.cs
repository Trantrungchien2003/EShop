using Microsoft.AspNetCore.Mvc;
using Shop.Application.Customers;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/resellers")]
public class ResellersController(IResellerService resellers) : ControllerBase
{
    [HttpGet]
    public Task<ResellerPage> ListAsync(string? search, int? page, int? pageSize, CancellationToken cancellationToken) =>
        resellers.ListAsync(search, page ?? 1, pageSize ?? 20, cancellationToken);

    [HttpPut("{userId:int}")]
    public async Task<IActionResult> UpdateAsync(int userId, SaveResellerRequest request, CancellationToken cancellationToken) =>
        await resellers.SetLevelAsync(userId, request.ResellerLevel, cancellationToken) ? NoContent() : NotFound();
}
