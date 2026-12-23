using Shop.Application.Products;
using Shop.Domain.Articles;

namespace Shop.Application.Articles;

public sealed record PublicArticle(
    int Id,
    ArticleKind Kind,
    string? CoverImageUrl,
    DateTimeOffset? PublishedAt,
    DateTimeOffset UpdatedAt,
    ArticleText Vi,
    ArticleText En,
    IReadOnlyList<ProductCardDto> Products);
