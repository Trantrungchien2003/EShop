using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Repositories;

public class CatalogRepository(ShopDbContext context, TimeProvider timeProvider) : ICatalogRepository
{
    private const string ConnectivityPath = "$.connectivity";

    private const string PaperWidthPath = "$.paperWidth";

    private const string BarcodeTypesPath = "$.barcodeTypes";

    private const int MaxSearchWords = 10;

    public async Task<PagedResult<ProductCardDto>> SearchAsync(
        CatalogQuery query, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var products = await FilterBaseAsync(query.CategoryId, query.Search, query.OnSale, now, cancellationToken);

        var brandIds = query.BrandId.Distinct().ToArray();
        if (brandIds.Length > 0)
        {
            products = products.Where(product => brandIds.Contains(product.BrandId));
        }

        products = FilterBySpec(products, ConnectivityPath, query.Connectivity);
        products = FilterBySpec(products, PaperWidthPath, query.PaperWidth);
        products = FilterBySpec(products, BarcodeTypesPath, query.BarcodeType);

        int totalCount;
        IQueryable<Product> page;
        if (query.MinPrice is null && query.MaxPrice is null && query.Sort == CatalogSort.Newest)
        {
            totalCount = await products.CountAsync(cancellationToken);
            page = products
                .OrderByDescending(product => product.Id)
                .Skip((query.Page - 1) * query.PageSize)
                .Take(query.PageSize);
        }
        else
        {
            var priced = products.WithEffectivePrice(query.Currency, now);
            if (query.MinPrice is { } minPrice)
            {
                priced = priced.Where(item => item.EffectivePrice != null && item.EffectivePrice >= minPrice);
            }

            if (query.MaxPrice is { } maxPrice)
            {
                priced = priced.Where(item => item.EffectivePrice != null && item.EffectivePrice <= maxPrice);
            }

            totalCount = await priced.CountAsync(cancellationToken);
            var ordered = query.Sort switch
            {
                CatalogSort.PriceAsc => priced
                    .OrderBy(item => item.EffectivePrice == null)
                    .ThenBy(item => item.EffectivePrice)
                    .ThenByDescending(item => item.Product.Id),
                CatalogSort.PriceDesc => priced
                    .OrderBy(item => item.EffectivePrice == null)
                    .ThenByDescending(item => item.EffectivePrice)
                    .ThenByDescending(item => item.Product.Id),
                _ => priced
                    .OrderByDescending(item => item.Product.Id),
            };

            page = ordered
                .Skip((query.Page - 1) * query.PageSize)
                .Take(query.PageSize)
                .Select(item => item.Product);
        }

        var rows = await page
            .Select(product => new
            {
                product.Id,
                product.Sku,
                Name = product.Translations.Single(text => text.Language == query.Language).Name,
                Slug = product.Translations.Single(text => text.Language == query.Language).Slug,
                ImageUrl = product.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                    .Select(image => image.Url).FirstOrDefault(),
                PriceVnd = product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Vnd)
                    .Select(price => (decimal?)price.Price).FirstOrDefault(),
                PriceUsd = product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Usd)
                    .Select(price => (decimal?)price.Price).FirstOrDefault(),
                product.IsQuoteOnly,
                Sale = product.Discounts
                    .Where(discount => discount.StartAt <= now && discount.EndAt > now)
                    .OrderBy(discount => discount.Id)
                    .Select(discount => new { discount.Percent, discount.EndAt })
                    .FirstOrDefault(),
            })
            .ToListAsync(cancellationToken);

        List<ProductCardDto> items =
        [
            .. rows.Select(row => new ProductCardDto(
                row.Id,
                row.Sku,
                row.Name,
                row.Slug,
                row.ImageUrl,
                row.PriceVnd,
                row.PriceUsd,
                row.IsQuoteOnly,
                !row.IsQuoteOnly && row.Sale is not null && row.PriceVnd is { } vnd && row.PriceUsd is { } usd
                    ? new ProductSaleDto(
                        row.Sale.Percent,
                        row.Sale.EndAt,
                        SalePrice.Calculate(CurrencyCode.Vnd, vnd, row.Sale.Percent),
                        SalePrice.Calculate(CurrencyCode.Usd, usd, row.Sale.Percent))
                    : null)),
        ];
        return new(items, totalCount, query.Page, query.PageSize);
    }

    public async Task<CatalogFiltersDto> GetFiltersAsync(
        CatalogFiltersQuery query, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var products = await FilterBaseAsync(query.CategoryId, query.Search, query.OnSale, now, cancellationToken);

        var brandRows = await products
            .GroupBy(product => new { product.BrandId, product.Brand!.Name })
            .Select(group => new { group.Key.BrandId, group.Key.Name, Count = group.Count() })
            .OrderBy(row => row.Name)
            .ThenBy(row => row.BrandId)
            .ToListAsync(cancellationToken);

        List<BrandFilterOptionDto> brands =
        [
            .. brandRows.Select(row => new BrandFilterOptionDto(row.BrandId, row.Name, row.Count)),
        ];
        var connectivity = await CountSpecValuesAsync(products, ConnectivityPath, cancellationToken);
        var paperWidth = await CountSpecValuesAsync(products, PaperWidthPath, cancellationToken);
        var barcodeType = await CountSpecValuesAsync(products, BarcodeTypesPath, cancellationToken);

        return new(brands, connectivity, paperWidth, barcodeType);
    }

    public async Task<IReadOnlyList<CatalogCategoryDto>> GetCategoriesAsync(CancellationToken cancellationToken)
    {
        var categories = await context.Categories.AsNoTracking()
            .Where(category => category.IsActive)
            .Include(category => category.Translations)
            .OrderBy(category => category.SortOrder)
            .ThenBy(category => category.Id)
            .ToListAsync(cancellationToken);

        return
        [
            .. categories.Select(category => new CatalogCategoryDto(
                category.Id,
                TextIn(category, Language.Vi),
                TextIn(category, Language.En))),
        ];

        static CategoryText TextIn(Category category, Language language)
        {
            var translation = category.Translations.Single(item => item.Language == language);
            return new(translation.Name, translation.Slug);
        }
    }

    private async Task<IQueryable<Product>> FilterBaseAsync(
        int? categoryId,
        string? search,
        bool onSale,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var products = context.Products.AsNoTracking().Where(product => product.IsActive);

        if (categoryId is { } id)
        {
            products = products.Where(product => product.CategoryId == id);
        }

        if (onSale)
        {
            products = products.Where(product => !product.IsQuoteOnly
                && product.Discounts.Any(discount => discount.StartAt <= now && discount.EndAt > now));
        }

        var words = SearchText.Normalize(search ?? string.Empty)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Distinct(StringComparer.Ordinal)
            .Take(MaxSearchWords)
            .ToArray();

        if (words.Length == 0)
        {
            return products;
        }

        // Brands and categories have no stored search name and there are only a few, so normalize them once in memory.
        var brands = await context.Brands.AsNoTracking()
            .Select(brand => new { brand.Id, brand.Name })
            .ToListAsync(cancellationToken);
        var normalizedBrands = brands
            .ConvertAll(brand => (brand.Id, SearchName: " " + SearchText.Normalize(brand.Name)));

        var categoryTranslations = await context.CategoryTranslations.AsNoTracking()
            .Select(translation => new { translation.CategoryId, translation.Name })
            .ToListAsync(cancellationToken);
        var normalizedCategories = categoryTranslations
            .ConvertAll(translation => (translation.CategoryId, SearchName: " " + SearchText.Normalize(translation.Name)));

        foreach (var word in words)
        {
            var wordPrefix = " " + word;
            var compactWord = word.Replace("-", string.Empty, StringComparison.Ordinal);
            var useCompactWord = compactWord.Length > 0;
            var matchingBrandIds = normalizedBrands
                .Where(brand => brand.SearchName.Contains(wordPrefix, StringComparison.Ordinal))
                .Select(brand => brand.Id)
                .ToArray();
            var matchingCategoryIds = normalizedCategories
                .Where(category => category.SearchName.Contains(wordPrefix, StringComparison.Ordinal))
                .Select(category => category.CategoryId)
                .Distinct()
                .ToArray();

            products = products.Where(product =>
                product.Translations.Any(text => (" " + text.SearchName).Contains(wordPrefix))
                || product.Sku.Contains(word)
                || (useCompactWord && product.Sku.Replace("-", string.Empty).Contains(compactWord))
                || matchingBrandIds.Contains(product.BrandId)
                || matchingCategoryIds.Contains(product.CategoryId));
        }

        return products;
    }

    private IQueryable<Product> FilterBySpec(IQueryable<Product> products, string path, string[] values)
    {
        if (values.Length == 0)
        {
            return products;
        }

        var jsonValues = JsonSerializer.Serialize(values);
        var ids = context.Database.SqlQuery<int>(
            $"""
            SELECT p.Id AS Value
            FROM Products p
            CROSS APPLY OPENJSON(p.Specs, {path}) s
            WHERE s.value IN (SELECT value FROM OPENJSON({jsonValues}))
            """);
        return products.Where(product => ids.Contains(product.Id));
    }

    private async Task<IReadOnlyList<SpecFilterOptionDto>> CountSpecValuesAsync(
        IQueryable<Product> products, string path, CancellationToken cancellationToken)
    {
        var pairs = context.Database.SqlQuery<SpecPair>(
            $"""
            SELECT DISTINCT p.Id AS ProductId, CAST(s.value AS nvarchar(100)) AS SpecValue
            FROM Products p
            CROSS APPLY OPENJSON(p.Specs, {path}) s
            WHERE s.value IS NOT NULL
            """);

        var rows = await pairs
            .Join(products, pair => pair.ProductId, product => product.Id, (pair, _) => pair.SpecValue)
            .GroupBy(value => value)
            .Select(group => new { Value = group.Key, Count = group.Count() })
            .OrderByDescending(row => row.Count)
            .ThenBy(row => row.Value)
            .ToListAsync(cancellationToken);

        return [.. rows.Select(row => new SpecFilterOptionDto(row.Value, row.Count))];
    }

    private sealed class SpecPair
    {
        public int ProductId { get; init; }

        public string SpecValue { get; init; } = string.Empty;
    }
}
