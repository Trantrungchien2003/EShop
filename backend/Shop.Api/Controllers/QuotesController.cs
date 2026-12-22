using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Application.Quotes;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/quotes")]
[AllowAnonymous]
public class QuotesController(QuoteService quotes) : ControllerBase
{
    /// <summary>Rendering a PDF costs more than a lookup, so each address gets a few per minute.</summary>
    public const string QuotePdfRateLimit = "QuotePdf";

    /// <summary>A POST only because the set of products is a JSON body; it saves nothing.</summary>
    [HttpPost("pdf")]
    [EnableRateLimiting(QuotePdfRateLimit)]
    public async Task<IActionResult> CreatePdfAsync(
        [FromBody] QuoteRequest request, CancellationToken cancellationToken)
    {
        var pdf = await quotes.CreatePdfAsync(request, cancellationToken);
        return File(pdf.Content, "application/pdf", pdf.FileName);
    }
}
