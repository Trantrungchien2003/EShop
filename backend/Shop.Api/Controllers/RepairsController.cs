using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Application.Repairs;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/repairs")]
[AllowAnonymous]
public class RepairsController(RepairService repairs) : ControllerBase
{
    public const string SubmitRateLimit = "SubmitRepair";
    public const string LookupRateLimit = "RepairLookup";

    [HttpPost]
    [EnableRateLimiting(SubmitRateLimit)]
    public async Task<ActionResult<SubmittedRepairDto>> SubmitAsync(
        [FromBody] SubmitRepairRequest request, CancellationToken cancellationToken) =>
        await repairs.SubmitAsync(request, cancellationToken) is { } ticket
            ? StatusCode(StatusCodes.Status201Created, ticket)
            : NoContent();

    [HttpPost("lookup")]
    [EnableRateLimiting(LookupRateLimit)]
    public async Task<ActionResult<RepairTrackingDto>> LookUpAsync(
        [FromBody] LookUpRepairRequest request, CancellationToken cancellationToken) =>
        await repairs.LookUpAsync(request, cancellationToken) is { } ticket ? ticket : NotFound();
}
