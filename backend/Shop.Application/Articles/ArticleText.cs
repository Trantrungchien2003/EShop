using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Articles;

public sealed record ArticleText(
    [Required, MaxLength(150)] string Title,
    [Required, MaxLength(150), RegularExpression(Slug.Pattern)] string Slug,
    [Required, MaxLength(300)] string Summary,
    [Required, MaxLength(50000)] string Body);
