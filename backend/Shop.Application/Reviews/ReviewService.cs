using Shop.Application.Common;
using Shop.Domain.Reviews;

namespace Shop.Application.Reviews;

public class ReviewService(IReviewRepository reviews, TimeProvider clock)
{
    private static string? Reason(ReviewPurchase purchase) =>
        purchase.Reviewed ? "alreadyReviewed" : purchase.OrderId is null ? "notPurchased" : null;

    public async Task<ReviewEligibility?> EligibilityAsync(int productId, int userId, CancellationToken ct)
    {
        var purchase = await reviews.PurchaseAsync(productId, userId, ct);
        if (purchase is null)
        {
            return null;
        }

        var reason = Reason(purchase);
        return new ReviewEligibility(reason is null, reason, ProductReview.ShortName(purchase.FullName));
    }

    public async Task<(ReviewDto? Review, string? Reason)> CreateAsync(CreateReviewRequest request, int userId, CancellationToken ct)
    {
        var purchase = await reviews.PurchaseAsync(request.ProductId, userId, ct);
        if (purchase is null)
        {
            return (null, null);
        }

        if (Reason(purchase) is { } reason)
        {
            return (null, reason);
        }

        var review = new ProductReview(request.ProductId, userId, purchase.OrderId!.Value,
            request.Rating, request.Comment, purchase.FullName, clock.GetUtcNow());
        try
        {
            await reviews.AddAsync(review, ct);
        }
        catch (DuplicateValueException)
        {
            return (null, "alreadyReviewed");
        }

        return (new ReviewDto(review.Id, review.DisplayName, review.Rating, review.Comment, review.CreatedAt), null);
    }

    public async Task<AdminReviewDto?> ChangeAsync(int id, ReviewVisibilityRequest request, int userId, CancellationToken ct)
    {
        var review = await reviews.FindAsync(id, ct);
        if (review is null)
        {
            return null;
        }

        if (!review.Version.SequenceEqual(request.Version))
        {
            throw new OutdatedVersionException("The review has changed.");
        }

        if (request.IsHidden == true)
        {
            if (string.IsNullOrWhiteSpace(request.Note))
            {
                throw new InvalidValueException(new Dictionary<string, string[]> { ["note"] = ["A reason is required."] });
            }

            review.Hide(request.Note, userId, clock.GetUtcNow());
        }
        else
        {
            review.Show();
        }

        return await reviews.SaveAsync(id, ct);
    }
}
