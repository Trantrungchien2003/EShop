using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Questions;
using Shop.Domain.Common;
using Shop.Domain.Questions;

namespace Shop.Infrastructure.Persistence.Repositories;

public class QuestionRepository(ShopDbContext context) : IQuestionRepository
{
    public Task<bool> VisibleAsync(int productId, CancellationToken ct) =>
        context.Products.AnyAsync(p => p.Id == productId && p.IsActive, ct);

    public Task<bool> ExistsAsync(Guid requestId, CancellationToken ct) =>
        context.ProductQuestions.AnyAsync(q => q.RequestId == requestId, ct);

    public async Task AddAsync(ProductQuestion question, CancellationToken ct)
    {
        context.ProductQuestions.Add(question);
        await context.SaveUniqueChangesAsync(ct);
    }

    public async Task<PagedResult<QuestionDto>?> ListAsync(int productId, int page, int pageSize, CancellationToken ct)
    {
        if (!await VisibleAsync(productId, ct))
        {
            return null;
        }

        var rows = context.ProductQuestions.Where(r => r.ProductId == productId && r.Status == QuestionStatus.Answered);
        var count = await rows.CountAsync(ct);
        var items = await rows.OrderByDescending(r => r.AnsweredAt).ThenByDescending(r => r.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(r => new QuestionDto(r.Id, r.DisplayName, r.Question, r.AnswerText!, r.AnsweredAt!.Value)).ToListAsync(ct);
        return new(items, count, page, pageSize);
    }

    private IQueryable<AdminQuestionDto> AdminRows(IQueryable<ProductQuestion> questions, string? search = null, bool oldestFirst = false)
    {
        var rows = from r in questions
                   join p in context.Products on r.ProductId equals p.Id
                   from t in p.Translations
                   where t.Language == Language.Vi
                   select new { r, p.Sku, t.Name, t.SearchName };
        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim();
            var normalized = SearchText.Normalize(search);
            rows = rows.Where(x => x.Sku.Contains(search) || x.SearchName.Contains(normalized) ||
                x.r.Question.Contains(search));
        }

        var ordered = oldestFirst
            ? rows.OrderBy(x => x.r.CreatedAt).ThenBy(x => x.r.Id)
            : rows.OrderByDescending(x => x.r.CreatedAt).ThenByDescending(x => x.r.Id);
        return ordered.Select(x => new AdminQuestionDto(x.r.Id, x.r.ProductId, x.Sku, x.Name,
            x.r.AskerName, x.r.Email, x.r.Question, x.r.Language, x.r.CreatedAt, x.r.Status,
            x.r.AnswerText, x.r.AnsweredAt, x.r.Version));
    }

    public async Task<PagedResult<AdminQuestionDto>> SearchAsync(AdminQuestionQuery query, CancellationToken ct)
    {
        var rows = AdminRows(context.ProductQuestions.Where(q => q.Status == query.Status), query.Search, query.Status == QuestionStatus.Pending);
        var count = await rows.CountAsync(ct);
        var items = await rows.Skip((query.Page - 1) * query.PageSize).Take(query.PageSize).ToListAsync(ct);
        return new(items, count, query.Page, query.PageSize);
    }

    public Task<ProductQuestion?> FindAsync(int id, CancellationToken ct) =>
        context.ProductQuestions.SingleOrDefaultAsync(r => r.Id == id, ct);

    public async Task<AdminQuestionDto?> SaveAsync(int id, CancellationToken ct)
    {
        try
        {
            await context.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The question changed concurrently.", exception);
        }

        return await AdminRows(context.ProductQuestions.Where(r => r.Id == id)).SingleOrDefaultAsync(ct);
    }
}
