using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Reviews;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Domain.Reviews;

namespace Shop.Infrastructure.Persistence.Repositories;

public class ReviewRepository(ShopDbContext context) : IReviewRepository
{
    public Task<ReviewPurchase?> PurchaseAsync(int productId, int userId, CancellationToken ct) =>
        context.Users.Where(u => u.Id == userId && !context.UserRoles.Any(role => role.UserId == u.Id))
            .Select(u => new ReviewPurchase(u.FullName,
                context.ProductReviews.Any(r => r.ProductId == productId && r.UserId == u.Id),
                context.Orders.Where(o => o.UserId == u.Id && o.Status == OrderStatus.Completed &&
                    o.Items.Any(i => i.ProductId == productId))
                    .OrderByDescending(o => o.Id).Select(o => (int?)o.Id).FirstOrDefault()))
            .SingleOrDefaultAsync(ct);

    public async Task AddAsync(ProductReview review, CancellationToken ct)
    {
        context.ProductReviews.Add(review);
        await context.SaveUniqueChangesAsync(ct);
    }

    public async Task<PagedResult<ReviewDto>?> ListAsync(int productId, int page, int pageSize, CancellationToken ct)
    {
        if (!await context.Products.AnyAsync(p => p.Id == productId && p.IsActive, ct))
        {
            return null;
        }

        var rows = context.ProductReviews.Where(r => r.ProductId == productId && !r.IsHidden);
        var count = await rows.CountAsync(ct);
        var items = await rows.OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(r => new ReviewDto(r.Id, r.DisplayName, r.Rating, r.Comment, r.CreatedAt)).ToListAsync(ct);
        return new(items, count, page, pageSize);
    }

    private IQueryable<AdminReviewDto> AdminRows(IQueryable<ProductReview> reviews, string? search = null)
    {
        var rows = from r in reviews
                   join p in context.Products on r.ProductId equals p.Id
                   join u in context.Users on r.UserId equals u.Id
                   from t in p.Translations
                   where t.Language == Language.Vi
                   select new { r, p.Sku, t.Name, t.SearchName, u.Email, u.FullName };
        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim();
            var normalized = SearchText.Normalize(search);
            rows = rows.Where(x => x.Sku.Contains(search) || x.SearchName.Contains(normalized) ||
                x.Email!.Contains(search) || x.FullName!.Contains(search) || x.r.DisplayName.Contains(search));
        }

        return rows.OrderByDescending(x => x.r.CreatedAt).ThenByDescending(x => x.r.Id)
            .Select(x => new AdminReviewDto(x.r.Id, x.r.ProductId, x.Sku, x.Name, x.Email!,
                x.r.DisplayName, x.r.Rating, x.r.Comment, x.r.CreatedAt, x.r.IsHidden,
                x.r.HiddenNote, x.r.HiddenAt, x.r.Version));
    }

    public async Task<PagedResult<AdminReviewDto>> SearchAsync(AdminReviewQuery query, CancellationToken ct)
    {
        var reviews = context.ProductReviews.AsQueryable();
        if (query.Status is { } status)
        {
            reviews = reviews.Where(r => r.IsHidden == (status == "hidden"));
        }

        if (query.Rating is { } rating)
        {
            reviews = reviews.Where(r => r.Rating == rating);
        }

        var rows = AdminRows(reviews, query.Search);
        var count = await rows.CountAsync(ct);
        var items = await rows.Skip((query.Page - 1) * query.PageSize).Take(query.PageSize).ToListAsync(ct);
        return new(items, count, query.Page, query.PageSize);
    }

    public Task<ProductReview?> FindAsync(int id, CancellationToken ct) =>
        context.ProductReviews.SingleOrDefaultAsync(r => r.Id == id, ct);

    public async Task<AdminReviewDto?> SaveAsync(int id, CancellationToken ct)
    {
        try
        {
            await context.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The review changed concurrently.", exception);
        }

        return await AdminRows(context.ProductReviews.Where(r => r.Id == id)).SingleOrDefaultAsync(ct);
    }
}
