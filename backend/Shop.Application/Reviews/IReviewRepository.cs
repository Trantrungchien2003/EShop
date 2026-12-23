using Shop.Application.Common;
using Shop.Domain.Reviews;

namespace Shop.Application.Reviews;

public interface IReviewRepository
{
    Task<ReviewPurchase?> PurchaseAsync(int productId, int userId, CancellationToken ct);
    Task AddAsync(ProductReview review, CancellationToken ct);
    Task<PagedResult<ReviewDto>?> ListAsync(int productId, int page, int pageSize, CancellationToken ct);
    Task<PagedResult<AdminReviewDto>> SearchAsync(AdminReviewQuery query, CancellationToken ct);
    Task<ProductReview?> FindAsync(int id, CancellationToken ct);
    Task<AdminReviewDto?> SaveAsync(int id, CancellationToken ct);
}
