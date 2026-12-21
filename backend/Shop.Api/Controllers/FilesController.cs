using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Files;
using Shop.Application.Products;

namespace Shop.Api.Controllers;

/// <summary>Serves uploaded files. The names cannot be guessed, and a changed file always gets a new name.</summary>
[ApiController]
[Route("api/files")]
[AllowAnonymous]
public class FilesController(IFileStorage files, ProductDownloadService downloads) : ControllerBase
{
    private static readonly Dictionary<string, string> _imageTypes = new()
    {
        [".jpg"] = "image/jpeg",
        [".png"] = "image/png",
        [".webp"] = "image/webp",
    };

    [HttpGet("images/{name}")]
    public IActionResult GetImage(string name)
    {
        if (!_imageTypes.TryGetValue(Path.GetExtension(name), out var contentType)
            || files.OpenRead(FileFolder.Images, name) is not { } content)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(content, contentType);
    }

    /// <summary>Always saved by the browser, never opened on this site.</summary>
    [HttpGet("downloads/{name}")]
    public async Task<IActionResult> GetDownloadAsync(string name, CancellationToken cancellationToken)
    {
        if (await downloads.OpenAsync(name, cancellationToken) is not { } download)
        {
            return NotFound();
        }

        Response.Headers.XContentTypeOptions = "nosniff";
        return File(download.Content, "application/octet-stream", download.FileName, enableRangeProcessing: true);
    }
}
