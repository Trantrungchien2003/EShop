using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Files;
using Shop.Application.Products;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/products/{productId:int}/images")]
[StaffOnly(RoleNames.Administrator)]
public class ProductImagesController(ProductImageService images) : ControllerBase
{
    // The request is slightly larger than the file in it.
    private const long MaxRequestBytes = FileRules.MaxImageBytes + (1024 * 1024);

    [HttpPost]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<ActionResult<ProductImageDto>> AddAsync(
        int productId, IFormFile file, CancellationToken cancellationToken)
    {
        await using var content = file.OpenReadStream();
        var image = await images.AddAsync(productId, new(file.FileName, file.Length, content), cancellationToken);
        return image is null ? NotFound() : Created(image.Url, image);
    }

    [HttpPut("order")]
    public async Task<IActionResult> ReorderAsync(
        int productId, ReorderImagesRequest request, CancellationToken cancellationToken) =>
        await images.ReorderAsync(productId, request.ImageIds, cancellationToken) ? NoContent() : NotFound();

    [HttpDelete("{imageId:int}")]
    public async Task<IActionResult> DeleteAsync(int productId, int imageId, CancellationToken cancellationToken) =>
        await images.DeleteAsync(productId, imageId, cancellationToken) ? NoContent() : NotFound();
}
