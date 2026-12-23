using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Api.Authorization;
using Shop.Application.Customers;
using Shop.Application.Reviews;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/account/reviews")]
[CustomerOnly]
public class CustomerReviewsController(ICustomerAccountService customers, ReviewService reviews) : ControllerBase
{
    public const string SubmitRateLimit = "reviews";

    [HttpGet("eligibility")]
    public async Task<ActionResult<ReviewEligibility>> EligibilityAsync([FromQuery] int productId, CancellationToken ct) =>
        await customers.GetCurrentIdAsync() is { } userId &&
        await reviews.EligibilityAsync(productId, userId, ct) is { } eligibility ? eligibility : Unauthorized();

    [HttpPost]
    [EnableRateLimiting(SubmitRateLimit)]
    public async Task<ActionResult<ReviewDto>> CreateAsync(CreateReviewRequest request, CancellationToken ct)
    {
        if (await customers.GetCurrentIdAsync() is not { } userId)
        {
            return Unauthorized();
        }

        var (review, reason) = await reviews.CreateAsync(request, userId, ct);
        if (reason is not null)
        {
            return Conflict(new { reason });
        }

        return review is null ? Unauthorized() : StatusCode(StatusCodes.Status201Created, review);
    }
}
