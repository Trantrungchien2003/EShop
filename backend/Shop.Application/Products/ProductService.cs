using Shop.Application.Common;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Products;

/// <summary>Lets administrators manage products, hidden ones included.</summary>
public class ProductService(IProductRepository products, ProductValidator validator, TimeProvider timeProvider)
{
    public Task<PagedResult<ProductSummaryDto>> SearchAsync(ProductQuery query, CancellationToken cancellationToken) =>
        products.SearchAsync(query, cancellationToken);

    public async Task<ProductDto?> GetAsync(int id, CancellationToken cancellationToken) =>
        await products.FindAsync(id, cancellationToken) is { } product ? ToDto(product) : null;

    /// <exception cref="InvalidValueException">The request breaks a product rule.</exception>
    /// <exception cref="DuplicateValueException">The SKU or a slug is already used.</exception>
    public async Task<ProductDto> CreateAsync(
        SaveProductRequest request, int userId, CancellationToken cancellationToken)
    {
        await EnsureValidAsync(request, product: null, cancellationToken);

        var product = new Product { Sku = request.Sku };
        ProductMapper.Apply(request, product, userId, timeProvider.GetUtcNow());
        products.Add(product);
        await products.SaveChangesAsync(cancellationToken);
        return ToDto(product);
    }

    /// <returns>Null when the product does not exist.</returns>
    /// <exception cref="InvalidValueException">The request breaks a product rule.</exception>
    /// <exception cref="DuplicateValueException">The SKU or a slug is already used.</exception>
    /// <exception cref="OutdatedVersionException">The product changed after it was opened.</exception>
    public async Task<ProductDto?> UpdateAsync(
        int id, SaveProductRequest request, int userId, CancellationToken cancellationToken)
    {
        var product = await products.FindAsync(id, cancellationToken);
        if (product is null)
        {
            return null;
        }

        await EnsureValidAsync(request, product, cancellationToken);
        ProductMapper.Apply(request, product, userId, timeProvider.GetUtcNow());
        products.RequireVersion(product, request.Version!);
        await products.SaveChangesAsync(cancellationToken);
        return ToDto(product);
    }

    private async Task EnsureValidAsync(SaveProductRequest request, Product? product, CancellationToken cancellationToken)
    {
        var errors = await validator.FindErrorsAsync(request, product, cancellationToken);
        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var id = product?.Id;
        List<string> takenFields = [];
        if (await products.IsSkuTakenAsync(request.Sku, id, cancellationToken))
        {
            takenFields.Add("sku");
        }

        if (await products.IsSlugTakenAsync(Language.Vi, request.Vi.Slug, id, cancellationToken))
        {
            takenFields.Add("vi.slug");
        }

        if (await products.IsSlugTakenAsync(Language.En, request.En.Slug, id, cancellationToken))
        {
            takenFields.Add("en.slug");
        }

        if (takenFields.Count > 0)
        {
            throw new DuplicateValueException(takenFields);
        }
    }

    private static ProductDto ToDto(Product product)
    {
        return new(
            product.Id,
            product.Version,
            product.Sku,
            product.CategoryId,
            product.BrandId,
            product.Stock,
            product.TracksSerials,
            product.WarrantyMonths,
            product.IsQuoteOnly,
            product.IsActive,
            PriceIn(CurrencyCode.Vnd),
            PriceIn(CurrencyCode.Usd),
            ProductPriceTierDto.FromProduct(product),
            ProductResellerPriceDto.FromProduct(product),
            product.YouTubeVideoId is { } videoId ? YouTubeVideo.ToUrl(videoId) : null,
            product.Specs,
            TextIn(Language.Vi),
            TextIn(Language.En),
            [.. product.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                .Select(image => new ProductImageDto(image.Id, image.Url))],
            [.. product.Downloads.OrderBy(download => download.Id)
                .Select(download => new ProductDownloadDto(
                    download.Id, download.Title, download.FileName, download.SizeBytes, download.Url))],
            [.. product.Accessories.OrderBy(item => item.SortOrder).ThenBy(item => item.AccessoryId)
                .Select(item => new ProductAccessoryDto(
                    item.AccessoryId,
                    item.Accessory!.Sku,
                    item.Accessory.Translations.Single(text => text.Language == Language.Vi).Name,
                    item.Accessory.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                        .Select(image => image.Url).FirstOrDefault(),
                    item.Accessory.IsActive))]);

        decimal? PriceIn(CurrencyCode currency) =>
            product.Prices.SingleOrDefault(item => item.CurrencyCode == currency)?.Price;

        ProductText TextIn(Language language)
        {
            var translation = product.Translations.Single(item => item.Language == language);
            return new(translation.Name, translation.Slug, translation.Description, translation.Compatibility);
        }
    }
}
