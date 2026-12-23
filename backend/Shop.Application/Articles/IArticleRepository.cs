using Shop.Application.Common;
using Shop.Domain.Articles;
using Shop.Domain.Common;

namespace Shop.Application.Articles;

public interface IArticleRepository
{
    Task<PagedResult<ArticleSummary>> ListAsync(ArticleKind? kind, ArticleStatus? status, int page, int pageSize, CancellationToken ct);
    Task<PagedResult<PublicArticleSummary>> PublishedAsync(Language language, ArticleKind? kind, int page, int pageSize, CancellationToken ct);
    Task<Article?> FindAsync(int id, CancellationToken ct, bool forUpdate = false);
    Task<Article?> PublishedBySlugAsync(string slug, Language language, CancellationToken ct);
    Task<bool> SlugTakenAsync(Language language, string slug, int? exceptId, CancellationToken ct);
    Task<List<string>> ExistingSkusAsync(string[] skus, CancellationToken ct);
    void Add(Article article);
    void Remove(Article article);
    Task SaveAsync(CancellationToken ct);
}
