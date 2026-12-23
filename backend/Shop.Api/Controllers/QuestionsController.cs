using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Application.Common;
using Shop.Application.Questions;

namespace Shop.Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/products/{id:int}/questions")]
public class QuestionsController(IQuestionRepository questions, QuestionService service) : ControllerBase
{
    public const string SubmitRateLimit = "submit-questions";

    [HttpGet]
    public async Task<ActionResult<PagedResult<QuestionDto>>> ListAsync(int id,
        [FromQuery, Range(1, 100_000)] int page = 1,
        [FromQuery, Range(1, 20)] int pageSize = 5, CancellationToken ct = default) =>
        await questions.ListAsync(id, page, pageSize, ct) is { } result ? result : NotFound();

    [HttpPost]
    [EnableRateLimiting(SubmitRateLimit)]
    public async Task<IActionResult> AskAsync(int id, AskQuestionRequest request, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(request.Website)) return NoContent();
        return await service.AskAsync(id, request, ct) ? Accepted() : NotFound();
    }
}
