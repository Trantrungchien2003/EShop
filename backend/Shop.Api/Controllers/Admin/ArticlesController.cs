using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Articles;
using Shop.Application.Common;
using Shop.Application.Files;
using Shop.Domain.Articles;
using Shop.Domain.Common;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/articles")]
public class ArticlesController(ArticleService articles) : ControllerBase
{
    private const long MaxRequestBytes = FileRules.MaxImageBytes + (1024 * 1024);
    [HttpGet]
    public Task<PagedResult<ArticleSummary>> ListAsync(ArticleKind? kind, ArticleStatus? status, CancellationToken ct, [Range(1, int.MaxValue / 100)] int page = 1, [Range(1, 100)] int pageSize = 20) =>
        articles.ListAsync(kind, status, page, pageSize, ct);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ArticleDetail>> GetAsync(int id, CancellationToken ct) =>
        await articles.GetAsync(id, ct) is { } article ? article : NotFound();

    [HttpGet("{id:int}/preview")]
    public async Task<ActionResult<PublicArticle>> PreviewAsync(int id, CancellationToken ct, Language language = Language.Vi) =>
        await articles.PreviewAsync(id, language, ct) is { } article ? article : NotFound();

    [HttpPost]
    public async Task<IActionResult> CreateAsync(SaveArticleRequest request, CancellationToken ct)
    {
        var article = (await articles.SaveAsync(null, request, ct))!;
        return Created($"/api/admin/articles/{article.Id}", article);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ArticleDetail>> UpdateAsync(int id, SaveArticleRequest request, CancellationToken ct) =>
        await articles.SaveAsync(id, request, ct) is { } article ? article : NotFound();

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct) =>
        await articles.DeleteAsync(id, ct) ? NoContent() : NotFound();

    [HttpPut("{id:int}/cover")]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<IActionResult> CoverAsync(int id, IFormFile file, CancellationToken ct)
    {
        await using var stream = file.OpenReadStream();
        var result = await articles.ChangeCoverAsync(id, new(file.FileName, file.Length, stream), ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpDelete("{id:int}/cover")]
    public async Task<ActionResult<ArticleDetail>> RemoveCoverAsync(int id, CancellationToken ct) =>
        await articles.ChangeCoverAsync(id, null, ct) is { } result ? result : NotFound();

    [HttpPost("{id:int}/images")]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<IActionResult> UploadAsync(int id, IFormFile file, CancellationToken ct)
    {
        await using var stream = file.OpenReadStream();
        var image = await articles.AddImageAsync(id, new(file.FileName, file.Length, stream), ct);
        return image is null ? NotFound() : Created(image.Url, image);
    }

    [HttpDelete("{id:int}/images/{imageId:int}")]
    public async Task<IActionResult> DeleteImageAsync(int id, int imageId, CancellationToken ct) =>
        await articles.DeleteImageAsync(id, imageId, ct) ? NoContent() : NotFound();
}
