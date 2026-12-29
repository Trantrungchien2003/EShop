using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Seeding;

/// <summary>
/// Fills an empty catalog with sample products for development. The prices, stock and warranty are invented.
/// </summary>
public class SampleDataSeeder(ShopDbContext context, TimeProvider timeProvider)
{
    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
    };

    /// <returns>The number of products added: zero when the catalog already has data.</returns>
    public async Task<int> SeedAsync(CancellationToken cancellationToken = default)
    {
        if (await context.Products.AnyAsync(cancellationToken)
            || await context.Categories.AnyAsync(cancellationToken)
            || await context.Brands.AnyAsync(cancellationToken))
        {
            return 0;
        }

        var catalog = await ReadCatalogAsync(cancellationToken);
        var brands = catalog.Brands.ToDictionary(
            data => data.Key, data => new Brand { Name = data.Name, Slug = data.Slug, LogoPath = data.LogoPath });
        var categories = catalog.Categories
            .Select((data, index) => (data.Key, Category: CreateCategory(data, index + 1)))
            .ToDictionary(item => item.Key, item => item.Category);
        var products = catalog.Products
            .Select(data => CreateProduct(data, brands[data.Brand], categories[data.Category]))
            .ToList();
        AddDiscounts(products);

        context.AddRange(categories.Values);
        context.AddRange(products);
        await context.SaveChangesAsync(cancellationToken);
        return products.Count;
    }

    private static async Task<SampleCatalog> ReadCatalogAsync(CancellationToken cancellationToken)
    {
        await using var stream = typeof(SampleDataSeeder).Assembly
            .GetManifestResourceStream(typeof(SampleDataSeeder), "SampleCatalog.json")
            ?? throw new InvalidOperationException("SampleCatalog.json is not embedded in the assembly.");
        return await JsonSerializer.DeserializeAsync<SampleCatalog>(stream, _jsonOptions, cancellationToken)
            ?? throw new InvalidOperationException("SampleCatalog.json is empty.");
    }

    private static Category CreateCategory(SampleCatalog.CategoryData data, int sortOrder) => new()
    {
        SortOrder = sortOrder,
        Translations =
        {
            new CategoryTranslation { Language = Language.Vi, Name = data.Vi.Name, Slug = data.Vi.Slug },
            new CategoryTranslation { Language = Language.En, Name = data.En.Name, Slug = data.En.Slug },
        },
    };

    private Product CreateProduct(SampleCatalog.ProductData data, Brand brand, Category category)
    {
        var product = new Product
        {
            Sku = data.Sku,
            Brand = brand,
            Category = category,
            WarrantyMonths = data.WarrantyMonths,
            IsQuoteOnly = data.IsQuoteOnly,
            Specs = data.Specs,
            Translations = { CreateTranslation(Language.Vi, data.Vi), CreateTranslation(Language.En, data.En) },
        };
        if (data.Stock > 0)
        {
            product.OpenStock(data.Stock, timeProvider.GetUtcNow());
        }

        if (data.PriceVnd is { } priceVnd)
        {
            product.Prices.Add(new ProductPrice { CurrencyCode = CurrencyCode.Vnd, Price = priceVnd });
        }

        if (data.PriceUsd is { } priceUsd)
        {
            product.Prices.Add(new ProductPrice { CurrencyCode = CurrencyCode.Usd, Price = priceUsd });
        }

        // The files are in frontend/public.
        var folder = $"/images/products/{data.Sku.ToLowerInvariant()}";
        for (var number = 1; number <= data.ImageCount; number++)
        {
            product.Images.Add(new ProductImage { Url = $"{folder}/{number}.webp", SortOrder = number });
        }

        return product;
    }

    private static ProductTranslation CreateTranslation(Language language, SampleCatalog.ProductText text) => new()
    {
        Language = language,
        Name = text.Name,
        Slug = text.Slug,
        Description = text.Description,
    };

    // Several running sales, some upcoming and some ended, so every case can be seen during development.
    private void AddDiscounts(List<Product> products)
    {
        var now = timeProvider.GetUtcNow();
        AddDiscount("OCPP-80A", 15, now.AddDays(-1), now.AddDays(90));
        AddDiscount("ACH-H70", 15, now.AddDays(-1), now.AddDays(90));
        AddDiscount("ACH-P60", 20, now.AddDays(-1), now.AddDays(60));
        AddDiscount("ACH-E20", 10, now.AddDays(-1), now.AddDays(45));
        AddDiscount("ACH-K75", 10, now.AddDays(-1), now.AddDays(75));
        AddDiscount("ACH-M90", 12, now.AddDays(-1), now.AddDays(60));
        AddDiscount("ACH-B10", 25, now.AddDays(-1), now.AddDays(45));
        AddDiscount("OCBS-2087", 10, now.AddDays(30), now.AddDays(60));
        AddDiscount("ACH-K87", 10, now.AddDays(30), now.AddDays(60));
        AddDiscount("ECD-410G", 20, now.AddDays(-30), now.AddDays(-1));
        AddDiscount("ACH-C65", 20, now.AddDays(-30), now.AddDays(-1));

        void AddDiscount(string sku, int percent, DateTimeOffset startAt, DateTimeOffset endAt) =>
            products.Single(product => product.Sku == sku).Discounts
                .Add(new ProductDiscount { Percent = percent, StartAt = startAt, EndAt = endAt });
    }
}
