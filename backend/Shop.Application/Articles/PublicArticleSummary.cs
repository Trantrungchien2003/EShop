using Shop.Domain.Articles;

namespace Shop.Application.Articles;

public sealed record PublicArticleSummary(
    int Id,
    ArticleKind Kind,
    string Title,
    string Slug,
    string Summary,
    string? CoverImageUrl,
    DateTimeOffset PublishedAt);
