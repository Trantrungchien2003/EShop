using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Common;
using Shop.Application.Questions;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/questions")]
[StaffOnly(RoleNames.Sales)]
public class QuestionsController(IQuestionRepository questions, QuestionService service) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<AdminQuestionDto>> SearchAsync([FromQuery] AdminQuestionQuery query, CancellationToken ct) =>
        questions.SearchAsync(query, ct);

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminQuestionDto>> ChangeAsync(int id, UpdateQuestionRequest request, CancellationToken ct) =>
        await service.ChangeAsync(id, request, User.GetUserId(), ct) is { } item ? item : NotFound();
}
