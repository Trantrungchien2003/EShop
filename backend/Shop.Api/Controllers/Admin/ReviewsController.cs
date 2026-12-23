using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Common;
using Shop.Application.Reviews;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/reviews")]
[StaffOnly(RoleNames.Sales)]
public class ReviewsController(IReviewRepository reviews, ReviewService service) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<AdminReviewDto>> SearchAsync([FromQuery] AdminReviewQuery query, CancellationToken ct) =>
        reviews.SearchAsync(query, ct);

    [HttpPut("{id:int}/visibility")]
    public async Task<ActionResult<AdminReviewDto>> ChangeAsync(int id, ReviewVisibilityRequest request, CancellationToken ct) =>
        await service.ChangeAsync(id, request, User.GetUserId(), ct) is { } item ? item : NotFound();
}
