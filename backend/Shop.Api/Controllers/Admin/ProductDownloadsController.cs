using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Files;
using Shop.Application.Products;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/products/{productId:int}/downloads")]
[StaffOnly(RoleNames.Administrator)]
public class ProductDownloadsController(ProductDownloadService downloads) : ControllerBase
{
    // The request is slightly larger than the file in it.
    private const long MaxRequestBytes = FileRules.MaxDownloadBytes + (1024 * 1024);

    [HttpPost]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<ActionResult<ProductDownloadDto>> AddAsync(
        int productId,
        [FromForm][Required][StringLength(200)] string title,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        await using var content = file.OpenReadStream();
        var download = await downloads.AddAsync(
            productId, title, new(file.FileName, file.Length, content), cancellationToken);
        return download is null ? NotFound() : Created(download.Url, download);
    }

    [HttpDelete("{downloadId:int}")]
    public async Task<IActionResult> DeleteAsync(int productId, int downloadId, CancellationToken cancellationToken) =>
        await downloads.DeleteAsync(productId, downloadId, cancellationToken) ? NoContent() : NotFound();
}
