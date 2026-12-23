using System.ComponentModel.DataAnnotations;
using Shop.Domain.Reviews;

namespace Shop.Application.Reviews;

public sealed record CreateReviewRequest(int ProductId, [Range(1, 5)] int Rating, [MaxLength(ProductReview.MaxCommentLength)] string? Comment);
