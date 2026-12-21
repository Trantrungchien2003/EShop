using Shop.Application.Common;
using Shop.Application.Files;
using Shop.Domain.Products;

namespace Shop.Application.Products;

/// <summary>Manages the drivers and documents of a product. Like the images, they do not change its version.</summary>
public class ProductDownloadService(IProductRepository products, IFileStorage files)
{
    /// <summary>
    /// Also works for hidden products, so that people who bought one can still install it. The address cannot be
    /// guessed and is only shown on the product page.
    /// </summary>
    /// <param name="name">The last part of the address.</param>
    /// <returns>Null when there is no such file.</returns>
    public async Task<DownloadContent?> OpenAsync(string name, CancellationToken cancellationToken)
    {
        var fileName = await products.FindDownloadFileNameAsync(
            FileUrl.Create(FileFolder.Downloads, name), cancellationToken);
        return fileName is not null && files.OpenRead(FileFolder.Downloads, name) is { } content
            ? new(fileName, content)
            : null;
    }

    /// <returns>Null when the product does not exist.</returns>
    /// <exception cref="InvalidValueException">The file is not accepted.</exception>
    public async Task<ProductDownloadDto?> AddAsync(
        int productId, string title, UploadedFile file, CancellationToken cancellationToken)
    {
        var product = await products.FindAsync(productId, cancellationToken);
        if (product is null)
        {
            return null;
        }

        if (product.Downloads.Count >= FileRules.MaxDownloads)
        {
            throw InvalidFile($"A product has at most {FileRules.MaxDownloads} downloads.");
        }

        if (file.Length > FileRules.MaxDownloadBytes)
        {
            throw InvalidFile($"A download has at most {FileRules.MaxDownloadBytes} bytes.");
        }

        var fileName = FileRules.CleanFileName(file.FileName);
        var extension = await FileRules.FindDownloadExtensionAsync(fileName, file.Content, cancellationToken)
            ?? throw InvalidFile("The file is not a ZIP, RAR, 7Z, EXE, MSI or PDF file.");

        var download = new Download
        {
            Title = title.Trim(),
            FileName = fileName,
            SizeBytes = file.Length,
            Url = await files.SaveAsync(FileFolder.Downloads, extension, file.Content, cancellationToken),
        };
        product.Downloads.Add(download);
        try
        {
            await products.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            files.Delete(download.Url);
            throw;
        }

        return new(download.Id, download.Title, download.FileName, download.SizeBytes, download.Url);
    }

    /// <returns>False when the product or the file does not exist.</returns>
    public async Task<bool> DeleteAsync(int productId, int downloadId, CancellationToken cancellationToken)
    {
        var product = await products.FindAsync(productId, cancellationToken);
        if (product?.Downloads.SingleOrDefault(item => item.Id == downloadId) is not { } download)
        {
            return false;
        }

        product.Downloads.Remove(download);
        await products.SaveChangesAsync(cancellationToken);
        files.Delete(download.Url);
        return true;
    }

    private static InvalidValueException InvalidFile(string message) =>
        new(new Dictionary<string, string[]> { ["file"] = [message] });
}
