using Shop.Application.Common;
using Shop.Application.Files;
using Shop.Application.Products;
using Shop.Domain.Articles;
using Shop.Domain.Common;

namespace Shop.Application.Articles;

public class ArticleService(IArticleRepository repository, ArticleValidator validator, ICatalogRepository catalog, IFileStorage files, TimeProvider clock)
{
    public Task<PagedResult<ArticleSummary>> ListAsync(ArticleKind? kind, ArticleStatus? status, int page, int pageSize, CancellationToken ct) =>
        repository.ListAsync(kind, status, page, pageSize, ct);

    public Task<PagedResult<PublicArticleSummary>> PublishedAsync(Language language, ArticleKind? kind, int page, int pageSize, CancellationToken ct) =>
        repository.PublishedAsync(language, kind, page, pageSize, ct);

    public async Task<PublicArticle?> PublishedBySlugAsync(string slug, Language language, CancellationToken ct) =>
        await RenderAsync(await repository.PublishedBySlugAsync(slug, language, ct), language, ct);

    public async Task<PublicArticle?> PreviewAsync(int id, Language language, CancellationToken ct) =>
        await RenderAsync(await repository.FindAsync(id, ct), language, ct);

    private async Task<PublicArticle?> RenderAsync(Article? article, Language language, CancellationToken ct)
    {
        if (article is null) return null;
        var vi = Text(article, Language.Vi);
        var en = Text(article, Language.En);
        var skus = ArticleBody.FindProductSkus(language == Language.Vi ? vi.Body : en.Body);
        var products = await catalog.GetCardsBySkusAsync([.. skus], language, ct);
        return new(article.Id, article.Kind, article.CoverImagePath, article.PublishedAt, article.UpdatedAt, vi, en, products);
    }

    public async Task<ArticleDetail?> GetAsync(int id, CancellationToken ct) =>
        await repository.FindAsync(id, ct) is { } article ? Detail(article) : null;

    public async Task<ArticleDetail?> SaveAsync(int? id, SaveArticleRequest request, CancellationToken ct)
    {
        var article = id.HasValue ? await repository.FindAsync(id.Value, ct, true) : new Article { CreatedAt = clock.GetUtcNow() };
        if (article is null) return null;
        if (id.HasValue && (request.Version is null || !EditVersion(article).SequenceEqual(request.Version)))
            throw new OutdatedVersionException();

        await validator.ValidateAsync(article, request, ct);
        await CheckSlugsAsync();

        if (!id.HasValue) repository.Add(article);
        article.Kind = request.Kind;
        article.Edit(request.IsPublished, clock.GetUtcNow());
        Apply(Language.Vi, request.Vi);
        Apply(Language.En, request.En);
        try
        {
            await repository.SaveAsync(ct);
        }
        catch (DuplicateValueException)
        {
            // A concurrent insert may have claimed either slug after the first check.
            await CheckSlugsAsync();
            throw;
        }
        return Detail(article);

        async Task CheckSlugsAsync()
        {
            List<string> duplicates = [];
            if (await repository.SlugTakenAsync(Language.Vi, request.Vi.Slug, id, ct)) duplicates.Add("vi.slug");
            if (await repository.SlugTakenAsync(Language.En, request.En.Slug, id, ct)) duplicates.Add("en.slug");
            if (duplicates.Count > 0) throw new DuplicateValueException(duplicates);
        }

        void Apply(Language language, ArticleText text)
        {
            var translation = article.Translations.SingleOrDefault(t => t.Language == language);
            if (translation is null)
            {
                translation = new ArticleTranslation { Language = language };
                article.Translations.Add(translation);
            }
            translation.Title = text.Title.Trim();
            translation.Slug = text.Slug;
            translation.Summary = text.Summary.Trim();
            translation.Body = text.Body;
        }
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct)
    {
        var article = await repository.FindAsync(id, ct, true);
        if (article is null) return false;
        var paths = article.Images.Select(i => i.Path).ToList();
        repository.Remove(article);
        await repository.SaveAsync(ct);
        if (article.CoverImagePath is { } cover) files.Delete(cover);
        foreach (var path in paths) files.Delete(path);
        return true;
    }

    public async Task<ArticleDetail?> ChangeCoverAsync(int id, UploadedFile? file, CancellationToken ct)
    {
        var article = await repository.FindAsync(id, ct, true);
        if (article is null) return null;
        var old = article.CoverImagePath;
        if (old is not null) CheckUnused(article, old);
        article.CoverImagePath = file is null ? null : await UploadAsync(file, ct);
        await SavePictureAsync(article.CoverImagePath, ct);
        if (old is not null) files.Delete(old);
        return Detail(article);
    }

    public async Task<ArticlePicture?> AddImageAsync(int id, UploadedFile file, CancellationToken ct)
    {
        var article = await repository.FindAsync(id, ct, true);
        if (article is null) return null;
        if (article.Images.Count >= Article.MaxImages) throw new ArticleImageConflictException("tooManyImages");
        var image = new ArticleImage { Path = await UploadAsync(file, ct), CreatedAt = clock.GetUtcNow() };
        article.Images.Add(image);
        await SavePictureAsync(image.Path, ct);
        return new(image.Id, image.Path);
    }

    public async Task<bool> DeleteImageAsync(int id, int imageId, CancellationToken ct)
    {
        var article = await repository.FindAsync(id, ct, true);
        if (article is null || article.Images.SingleOrDefault(i => i.Id == imageId) is not { } image) return false;
        CheckUnused(article, image.Path);
        article.Images.Remove(image);
        await repository.SaveAsync(ct);
        files.Delete(image.Path);
        return true;
    }

    private static void CheckUnused(Article article, string path)
    {
        if (article.Translations.Any(t => ArticleBody.FindImagePaths(t.Body).Contains(path)))
            throw new ArticleImageConflictException("imageInUse");
    }

    private async Task<string> UploadAsync(UploadedFile file, CancellationToken ct)
    {
        var extension = await FileRules.ValidateImageAsync(file, ct);
        return await files.SaveAsync(FileFolder.Images, extension, file.Content, ct);
    }

    private async Task SavePictureAsync(string? path, CancellationToken ct)
    {
        try
        {
            await repository.SaveAsync(ct);
        }
        catch
        {
            if (path is not null) files.Delete(path);
            throw;
        }
    }

    // SQL rowversion protects writes, but a cover change must not invalidate an open editor.
    private static byte[] EditVersion(Article article) => BitConverter.GetBytes(article.UpdatedAt.UtcTicks);

    private static ArticleDetail Detail(Article a) => new(a.Id, a.Kind, a.IsPublished, a.PublishedAt, a.CreatedAt, a.UpdatedAt, a.CoverImagePath,
        [.. a.Images.OrderBy(i => i.Id).Select(i => new ArticlePicture(i.Id, i.Path))], Text(a, Language.Vi), Text(a, Language.En), EditVersion(a));

    private static ArticleText Text(Article article, Language language)
    {
        var t = article.Translations.Single(t => t.Language == language);
        return new(t.Title, t.Slug, t.Summary, t.Body);
    }
}
