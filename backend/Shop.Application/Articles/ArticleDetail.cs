using Shop.Domain.Articles;

namespace Shop.Application.Articles;

public sealed record ArticleDetail(
    int Id,
    ArticleKind Kind,
    bool IsPublished,
    DateTimeOffset? PublishedAt,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    string? CoverImageUrl,
    IReadOnlyList<ArticlePicture> Images,
    ArticleText Vi,
    ArticleText En,
    byte[] Version);
