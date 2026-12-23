using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Stock;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/serials")]
[StaffOnly(RoleNames.Sales, RoleNames.Warehouse)]
public class SerialsController(SerialAssignmentService serials) : ControllerBase
{
    [HttpGet("{**serialNumber}")]
    public async Task<ActionResult<SerialLookupDto>> LookupAsync(string serialNumber, CancellationToken cancellationToken)
    {
        // ASP.NET Core leaves encoded slashes in route values. Slash is valid in a serial number.
        var number = serialNumber.Replace("%2F", "/", StringComparison.OrdinalIgnoreCase);
        return await serials.LookupAsync(number, cancellationToken) is { } result ? result : NotFound();
    }
}
