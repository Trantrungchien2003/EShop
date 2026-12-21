using Shop.Application.Common;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Products;

/// <summary>Lets administrators manage products, hidden ones included.</summary>
public class ProductService(IProductRepository products, ProductValidator validator)
{
    public Task<PagedResult<ProductSummaryDto>> SearchAsync(ProductQuery query, CancellationToken cancellationToken) =>
        products.SearchAsync(query, cancellationToken);

    public async Task<ProductDto?> GetAsync(int id, CancellationToken cancellationToken) =>
        await products.FindAsync(id, cancellationToken) is { } product ? ToDto(product) : null;

    /// <exception cref="InvalidValueException">The request breaks a product rule.</exception>
    /// <exception cref="DuplicateValueException">The SKU or a slug is already used.</exception>
    public async Task<ProductDto> CreateAsync(SaveProductRequest request, CancellationToken cancellationToken)
    {
        await EnsureValidAsync(request, id: null, cancellationToken);

        var product = new Product { Sku = request.Sku };
        Apply(request, product);
        products.Add(product);
        await products.SaveChangesAsync(cancellationToken);
        return ToDto(product);
    }

    /// <returns>Null when the product does not exist.</returns>
    /// <exception cref="InvalidValueException">The request breaks a product rule.</exception>
    /// <exception cref="DuplicateValueException">The SKU or a slug is already used.</exception>
    /// <exception cref="OutdatedVersionException">The product changed after it was opened.</exception>
    public async Task<ProductDto?> UpdateAsync(int id, SaveProductRequest request, CancellationToken cancellationToken)
    {
        var product = await products.FindAsync(id, cancellationToken);
        if (product is null)
        {
            return null;
        }

        await EnsureValidAsync(request, id, cancellationToken);
        Apply(request, product);
        products.RequireVersion(product, request.Version!);
        await products.SaveChangesAsync(cancellationToken);
        return ToDto(product);
    }

    private async Task EnsureValidAsync(SaveProductRequest request, int? id, CancellationToken cancellationToken)
    {
        var errors = await validator.FindErrorsAsync(request, id, cancellationToken);
        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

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

    private static void Apply(SaveProductRequest request, Product product)
    {
        product.Sku = request.Sku;
        product.CategoryId = request.CategoryId;
        product.BrandId = request.BrandId;
        product.Stock = request.Stock;
        product.WarrantyMonths = request.WarrantyMonths;
        product.IsQuoteOnly = request.IsQuoteOnly;
        product.IsActive = request.IsActive;
        product.Specs = request.Specs.ToDictionary(
            spec => spec.Key,
            spec => spec.Value.Select(value => value.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).ToArray());
        ApplyText(Language.Vi, request.Vi);
        ApplyText(Language.En, request.En);
        ApplyPrice(CurrencyCode.Vnd, request.PriceVnd);
        ApplyPrice(CurrencyCode.Usd, request.PriceUsd);

        void ApplyText(Language language, ProductText text)
        {
            var name = text.Name.Trim();
            var translation = product.Translations.SingleOrDefault(item => item.Language == language);
            if (translation is null)
            {
                translation = new ProductTranslation { Language = language, Name = name, Slug = text.Slug };
                product.Translations.Add(translation);
            }

            translation.Name = name;
            translation.Slug = text.Slug;
            translation.Description = text.Description.Trim();
        }

        void ApplyPrice(CurrencyCode currency, decimal? amount)
        {
            var price = product.Prices.SingleOrDefault(item => item.CurrencyCode == currency);
            if (amount is null)
            {
                if (price is not null)
                {
                    product.Prices.Remove(price);
                }
            }
            else if (price is null)
            {
                product.Prices.Add(new ProductPrice { CurrencyCode = currency, Price = amount.Value });
            }
            else
            {
                price.Price = amount.Value;
            }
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
            product.WarrantyMonths,
            product.IsQuoteOnly,
            product.IsActive,
            PriceIn(CurrencyCode.Vnd),
            PriceIn(CurrencyCode.Usd),
            product.Specs,
            TextIn(Language.Vi),
            TextIn(Language.En),
            [.. product.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                .Select(image => new ProductImageDto(image.Id, image.Url))],
            [.. product.Downloads.OrderBy(download => download.Id)
                .Select(download => new ProductDownloadDto(
                    download.Id, download.Title, download.FileName, download.SizeBytes, download.Url))]);

        decimal? PriceIn(CurrencyCode currency) =>
            product.Prices.SingleOrDefault(item => item.CurrencyCode == currency)?.Price;

        ProductText TextIn(Language language)
        {
            var translation = product.Translations.Single(item => item.Language == language);
            return new(translation.Name, translation.Slug, translation.Description);
        }
    }
}
