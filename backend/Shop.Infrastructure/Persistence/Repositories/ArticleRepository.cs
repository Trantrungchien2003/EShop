using Microsoft.EntityFrameworkCore;
using Shop.Application.Articles;
using Shop.Application.Common;
using Shop.Domain.Articles;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Persistence.Repositories;

public class ArticleRepository(ShopDbContext context) : IArticleRepository
{
    private IQueryable<Article> Filter(ArticleKind? kind) =>
        context.Articles.AsNoTracking().Where(a => kind == null || a.Kind == kind);

    public async Task<PagedResult<ArticleSummary>> ListAsync(ArticleKind? kind, ArticleStatus? status, int page, int pageSize, CancellationToken ct)
    {
        var query = Filter(kind);
        if (status.HasValue) query = query.Where(a => a.IsPublished == (status == ArticleStatus.Published));
        var count = await query.CountAsync(ct);
        var items = await query.OrderByDescending(a => a.UpdatedAt).ThenByDescending(a => a.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(a => new ArticleSummary(a.Id, a.Kind, a.Translations.First(t => t.Language == Language.Vi).Title, a.CoverImagePath, a.IsPublished, a.PublishedAt, a.UpdatedAt))
            .ToListAsync(ct);
        return new(items, count, page, pageSize);
    }

    public async Task<PagedResult<PublicArticleSummary>> PublishedAsync(Language language, ArticleKind? kind, int page, int pageSize, CancellationToken ct)
    {
        var query = Filter(kind).Where(a => a.IsPublished);
        var count = await query.CountAsync(ct);
        var items = await query.OrderByDescending(a => a.PublishedAt).ThenByDescending(a => a.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(a => new { a.Id, a.Kind, a.CoverImagePath, a.PublishedAt, Text = a.Translations.First(t => t.Language == language) })
            .Select(a => new PublicArticleSummary(a.Id, a.Kind, a.Text.Title, a.Text.Slug, a.Text.Summary, a.CoverImagePath, a.PublishedAt!.Value))
            .ToListAsync(ct);
        return new(items, count, page, pageSize);
    }

    public Task<Article?> PublishedBySlugAsync(string slug, Language language, CancellationToken ct) =>
        context.Articles.AsNoTracking().Where(a => a.IsPublished && a.Translations.Any(t => t.Slug == slug))
            .OrderByDescending(a => a.Translations.Any(t => t.Language == language && t.Slug == slug))
            .Include(a => a.Translations).FirstOrDefaultAsync(ct);

    public async Task<Article?> FindAsync(int id, CancellationToken ct, bool forUpdate = false)
    {
        IQueryable<Article> query = context.Articles;
        if (forUpdate)
        {
            // Serialize image limits, reference checks and edits for one article.
            await context.Database.BeginTransactionAsync(ct);
            query = context.Articles.FromSql($"SELECT * FROM [Articles] WITH (UPDLOCK) WHERE [Id] = {id}");
        }
        return await query.Include(a => a.Images).Include(a => a.Translations).AsSplitQuery().SingleOrDefaultAsync(a => a.Id == id, ct);
    }

    public Task<bool> SlugTakenAsync(Language language, string slug, int? exceptId, CancellationToken ct) =>
        context.ArticleTranslations.AnyAsync(t => t.Language == language && t.Slug == slug && t.ArticleId != exceptId, ct);

    public Task<List<string>> ExistingSkusAsync(string[] skus, CancellationToken ct) =>
        context.Products.Where(p => skus.Contains(p.Sku)).Select(p => p.Sku).ToListAsync(ct);

    public void Add(Article article) => context.Articles.Add(article);
    public void Remove(Article article) => context.Articles.Remove(article);

    public async Task SaveAsync(CancellationToken ct)
    {
        try
        {
            await context.SaveUniqueChangesAsync(ct);
            if (context.Database.CurrentTransaction is { } transaction) await transaction.CommitAsync(ct);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            throw new OutdatedVersionException("The article has changed.", ex);
        }
    }
}
