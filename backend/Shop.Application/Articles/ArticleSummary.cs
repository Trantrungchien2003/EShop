using Shop.Domain.Articles;

namespace Shop.Application.Articles;

public sealed record ArticleSummary(
    int Id,
    ArticleKind Kind,
    string ViTitle,
    string? CoverImageUrl,
    bool IsPublished,
    DateTimeOffset? PublishedAt,
    DateTimeOffset UpdatedAt);
