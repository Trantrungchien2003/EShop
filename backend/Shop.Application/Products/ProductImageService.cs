using Shop.Application.Common;
using Shop.Application.Files;
using Shop.Domain.Products;

namespace Shop.Application.Products;

/// <summary>
/// Changes the images of a product one at a time. The product keeps its version, so a form that is open at the same
/// time can still be saved.
/// </summary>
public class ProductImageService(IProductRepository products, IFileStorage files)
{
    /// <returns>Null when the product does not exist.</returns>
    /// <exception cref="InvalidValueException">The file is not an accepted image.</exception>
    public async Task<ProductImageDto?> AddAsync(int productId, UploadedFile file, CancellationToken cancellationToken)
    {
        var product = await products.FindAsync(productId, cancellationToken);
        if (product is null)
        {
            return null;
        }

        if (product.Images.Count >= FileRules.MaxImages)
        {
            throw InvalidFile($"A product has at most {FileRules.MaxImages} images.");
        }

        if (file.Length > FileRules.MaxImageBytes)
        {
            throw InvalidFile($"An image has at most {FileRules.MaxImageBytes} bytes.");
        }

        var extension = await FileRules.FindImageExtensionAsync(file.Content, cancellationToken)
            ?? throw InvalidFile("The file is not a JPEG, PNG or WebP image.");

        var image = new ProductImage
        {
            Url = await files.SaveAsync(FileFolder.Images, extension, file.Content, cancellationToken),
            SortOrder = product.Images.Select(item => item.SortOrder).DefaultIfEmpty().Max() + 1,
        };
        product.Images.Add(image);
        try
        {
            await products.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            files.Delete(image.Url);
            throw;
        }

        return new(image.Id, image.Url);
    }

    /// <returns>False when the product does not exist.</returns>
    /// <exception cref="OutdatedVersionException">The product now has other images than the ones listed.</exception>
    public async Task<bool> ReorderAsync(
        int productId, IReadOnlyCollection<int> imageIds, CancellationToken cancellationToken)
    {
        var product = await products.FindAsync(productId, cancellationToken);
        if (product is null)
        {
            return false;
        }

        if (!product.Images.Select(image => image.Id).Order().SequenceEqual(imageIds.Order()))
        {
            throw new OutdatedVersionException();
        }

        foreach (var (index, id) in imageIds.Index())
        {
            product.Images.Single(image => image.Id == id).SortOrder = index + 1;
        }

        await products.SaveChangesAsync(cancellationToken);
        return true;
    }

    /// <returns>False when the product or the image does not exist.</returns>
    public async Task<bool> DeleteAsync(int productId, int imageId, CancellationToken cancellationToken)
    {
        var product = await products.FindAsync(productId, cancellationToken);
        if (product?.Images.SingleOrDefault(item => item.Id == imageId) is not { } image)
        {
            return false;
        }

        product.Images.Remove(image);
        await products.SaveChangesAsync(cancellationToken);
        files.Delete(image.Url);
        return true;
    }

    private static InvalidValueException InvalidFile(string message) =>
        new(new Dictionary<string, string[]> { ["file"] = [message] });
}
