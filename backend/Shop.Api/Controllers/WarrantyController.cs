using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Application.Warranties;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/warranty")]
[AllowAnonymous]
public class WarrantyController(WarrantyService warranties) : ControllerBase
{
    public const string LookupRateLimit = "WarrantyLookup";

    [HttpPost("lookup")]
    [EnableRateLimiting(LookupRateLimit)]
    public async Task<ActionResult<WarrantyLookupDto>> LookUpAsync(
        [FromBody] LookUpWarrantyRequest request, CancellationToken cancellationToken) =>
        await warranties.LookUpAsync(request, cancellationToken) is { } result ? result : NotFound();
}
