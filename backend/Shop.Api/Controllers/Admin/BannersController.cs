using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Banners;
using Shop.Application.Files;
using Shop.Domain.Banners;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/banners")]
public class BannersController(BannerService banners) : ControllerBase
{
    private const long MaxRequestBytes = FileRules.MaxImageBytes + (1024 * 1024);

    [HttpGet]
    public Task<BannerPage> ListAsync(BannerStatus? status, CancellationToken cancellationToken, [Range(1, int.MaxValue / 100)] int page = 1, [Range(1, 100)] int pageSize = 20) =>
        banners.ListAsync(status, page, pageSize, cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<BannerDetail>> GetAsync(int id, CancellationToken cancellationToken) =>
        await banners.GetAsync(id, cancellationToken) is { } banner ? banner : NotFound();

    [HttpPost]
    public async Task<IActionResult> CreateAsync(SaveBannerRequest request, CancellationToken cancellationToken)
    {
        var banner = (await banners.SaveAsync(null, request, cancellationToken))!;
        return Created($"/api/admin/banners/{banner.Id}", banner);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<BannerDetail>> UpdateAsync(int id, SaveBannerRequest request, CancellationToken cancellationToken) =>
        await banners.SaveAsync(id, request, cancellationToken) is { } banner ? banner : NotFound();

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken cancellationToken) =>
        await banners.DeleteAsync(id, cancellationToken) ? NoContent() : NotFound();

    [HttpPut("{id:int}/image")]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<ActionResult<BannerDetail>> UploadAsync(int id, [FromQuery] string kind, IFormFile file, CancellationToken cancellationToken)
    {
        await using var stream = file.OpenReadStream();
        return await banners.ChangeImageAsync(id, kind, new(file.FileName, file.Length, stream), cancellationToken) is { } banner ? banner : NotFound();
    }

    [HttpDelete("{id:int}/image")]
    public async Task<ActionResult<BannerDetail>> RemoveImageAsync(int id, [FromQuery] string kind, CancellationToken cancellationToken) =>
        await banners.ChangeImageAsync(id, kind, null, cancellationToken) is { } banner ? banner : NotFound();
}
