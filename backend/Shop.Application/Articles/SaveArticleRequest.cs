using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Shop.Domain.Articles;

namespace Shop.Application.Articles;

public sealed record SaveArticleRequest(
    [property: JsonRequired] ArticleKind Kind,
    [property: JsonRequired] bool IsPublished,
    [Required] ArticleText Vi,
    [Required] ArticleText En,
    byte[]? Version = null);
