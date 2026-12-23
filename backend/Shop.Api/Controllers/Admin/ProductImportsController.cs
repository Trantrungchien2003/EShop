using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Common;
using Shop.Application.Files;
using Shop.Application.ProductImports;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/products/import")]
[StaffOnly(RoleNames.Administrator)]
public class ProductImportsController(ProductImportService imports) : ControllerBase
{
    // The request is slightly larger than the file in it.
    private const long MaxRequestBytes = FileRules.MaxImportBytes + (1024 * 1024);

    [HttpGet("template")]
    public async Task<FileContentResult> GetTemplateAsync(CancellationToken cancellationToken) =>
        File(
            await imports.CreateTemplateAsync(cancellationToken),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "mau-nhap-san-pham.xlsx");

    /// <summary>Shows what the import would do. Saves nothing.</summary>
    [HttpPost("preview")]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<ProductImportDto> PreviewAsync(IFormFile file, CancellationToken cancellationToken)
    {
        await using var content = Open(file);
        return await imports.PreviewAsync(content, cancellationToken);
    }

    /// <summary>Saves the valid rows and answers what was done with each row.</summary>
    [HttpPost]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<ProductImportDto> ImportAsync(IFormFile file, CancellationToken cancellationToken)
    {
        await using var content = Open(file);
        return await imports.ImportAsync(content, User.GetUserId(), cancellationToken);
    }

    private static Stream Open(IFormFile file) => file.Length <= FileRules.MaxImportBytes
        ? file.OpenReadStream()
        : throw new InvalidValueException(
            new Dictionary<string, string[]> { ["file"] = [$"A file has at most {FileRules.MaxImportBytes} bytes."] });
}
