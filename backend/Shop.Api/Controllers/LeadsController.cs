using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Application.Leads;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/leads")]
[AllowAnonymous]
public class LeadsController(LeadService leads) : ControllerBase
{
    public const string SubmitLeadRateLimit = "SubmitLead";

    [HttpPost]
    [EnableRateLimiting(SubmitLeadRateLimit)]
    public async Task<IActionResult> SubmitAsync(
        [FromBody] SubmitLeadRequest request, CancellationToken cancellationToken)
    {
        await leads.SubmitAsync(request, cancellationToken);
        return NoContent();
    }
}
