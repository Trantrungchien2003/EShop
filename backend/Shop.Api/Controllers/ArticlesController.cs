using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Articles;
using Shop.Application.Common;
using Shop.Domain.Articles;
using Shop.Domain.Common;

namespace Shop.Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/articles")]
public class ArticlesController(ArticleService articles) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<PublicArticleSummary>> ListAsync(ArticleKind? kind, CancellationToken ct, Language language = Language.Vi, [Range(1, int.MaxValue / 48)] int page = 1, [Range(1, 48)] int pageSize = 12) =>
        articles.PublishedAsync(language, kind, page, pageSize, ct);

    [HttpGet("{slug}")]
    public async Task<ActionResult<PublicArticle>> GetAsync(string slug, CancellationToken ct, Language language = Language.Vi) =>
        await articles.PublishedBySlugAsync(slug, language, ct) is { } article ? article : NotFound();
}
