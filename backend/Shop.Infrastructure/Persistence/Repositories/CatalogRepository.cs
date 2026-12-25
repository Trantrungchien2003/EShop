using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Reviews;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Orders;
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

        var items = await ProjectCardsAsync(page, query.Language!.Value, now, cancellationToken);
        return new(items, totalCount, query.Page, query.PageSize);
    }

    public async Task<IReadOnlyList<ProductCardDto>?> GetAccessoriesAsync(
        int productId, Language language, CancellationToken cancellationToken)
    {
        var isVisible = await context.Products.AsNoTracking()
            .AnyAsync(product => product.Id == productId && product.IsActive, cancellationToken);
        if (!isVisible)
        {
            return null;
        }

        var now = timeProvider.GetUtcNow();
        var accessories = context.ProductAccessories.AsNoTracking()
            .Where(item => item.ProductId == productId && item.Accessory!.IsActive)
            .OrderBy(item => item.SortOrder)
            .ThenBy(item => item.AccessoryId)
            .Select(item => item.Accessory!);

        return await ProjectCardsAsync(accessories, language, now, cancellationToken);
    }

    // The SKU column uses the shop's case-insensitive collation.
    public Task<string?> GetSlugBySkuAsync(string sku, Language language, CancellationToken cancellationToken) =>
        context.Products.Where(product => product.IsActive && product.Sku == sku)
            .SelectMany(product => product.Translations)
            .Where(translation => translation.Language == language)
            .Select(translation => translation.Slug)
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<ProductDetailDto?> GetBySlugAsync(
        string slug, Language preferredLanguage, CancellationToken cancellationToken)
    {
        var productId = await context.ProductTranslations.AsNoTracking()
            .Where(translation => translation.Slug == slug)
            .Join(
                context.Products.AsNoTracking().Where(product => product.IsActive),
                translation => translation.ProductId,
                product => product.Id,
                (translation, product) => new { product.Id, translation.Language })
            .OrderBy(match => match.Language == preferredLanguage ? 0 : 1)
            .ThenBy(match => match.Id)
            .Select(match => (int?)match.Id)
            .FirstOrDefaultAsync(cancellationToken);

        if (productId is null)
        {
            return null;
        }

        var now = timeProvider.GetUtcNow();
        var product = await context.Products.AsNoTracking()
            .Include(item => item.Brand)
            .Include(item => item.Category!)
                .ThenInclude(category => category.Translations)
            .Include(item => item.Translations)
            .Include(item => item.Images)
            .Include(item => item.Downloads)
            .Include(item => item.Prices)
            .Include(item => item.PriceTiers)
            .Include(item => item.Discounts.Where(discount => discount.StartAt <= now && discount.EndAt > now))
            .AsSplitQuery()
            .SingleOrDefaultAsync(item => item.Id == productId.Value, cancellationToken);

        if (product is null)
        {
            return null;
        }

        var category = product.Category is { IsActive: true } activeCategory
            ? ToCategoryDto(activeCategory)
            : null;
        var priceVnd = product.IsQuoteOnly
            ? null
            : product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Vnd)
                .Select(price => (decimal?)price.Price)
                .FirstOrDefault();
        var priceUsd = product.IsQuoteOnly
            ? null
            : product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Usd)
                .Select(price => (decimal?)price.Price)
                .FirstOrDefault();
        var activeSale = product.Discounts
            .OrderBy(discount => discount.Id)
            .Select(discount => new ActiveSale(discount.Percent, discount.EndAt))
            .FirstOrDefault();

        var summary = await context.ProductReviews
            .Where(r => r.ProductId == product.Id && !r.IsHidden)
            .GroupBy(r => r.ProductId)
            .Select(g => new { Sum = g.Sum(r => (long)r.Rating), Count = g.Count() })
            .SingleOrDefaultAsync(cancellationToken);

        return new ProductDetailDto(
            product.Id,
            product.Sku,
            ProductTextIn(product, Language.Vi),
            ProductTextIn(product, Language.En),
            product.Brand!.Name,
            product.Brand.IsActive ? product.Brand.LogoPath : null,
            category,
            [
                .. product.Images
                    .OrderBy(image => image.SortOrder)
                    .ThenBy(image => image.Id)
                    .Select(image => image.Url),
            ],
            product.Specs,
            product.WarrantyMonths,
            product.Stock > 0,
            product.IsQuoteOnly,
            priceVnd,
            priceUsd,
            ProductPriceTierDto.FromProduct(product),
            ToSaleDto(product.IsQuoteOnly, priceVnd, priceUsd, activeSale),
            product.YouTubeVideoId,
            [
                .. product.Downloads
                    .OrderBy(download => download.Id)
                    .Select(download => new ProductDownloadDto(
                        download.Id, download.Title, download.FileName, download.SizeBytes, download.Url)),
            ],
            summary is null ? new ReviewSummary(null, 0)
                : new ReviewSummary(Math.Round((decimal)summary.Sum / summary.Count, 1, MidpointRounding.AwayFromZero), summary.Count));
    }

    public async Task<IReadOnlyList<ProductCompareDto>> GetForCompareAsync(
        IReadOnlyList<int> productIds, Language language, CancellationToken cancellationToken)
    {
        var ids = productIds.ToArray();
        var products = context.Products.AsNoTracking()
            .Where(product => product.IsActive && ids.Contains(product.Id));
        var rows = await ProductsWithCards(products, language, timeProvider.GetUtcNow())
            .Select(row => new
            {
                row.Card,
                Brand = row.Product.Brand!.Name,
                CategoryId = row.Product.Category!.IsActive ? (int?)row.Product.CategoryId : null,
                CategoryName = row.Product.Category.IsActive
                    ? row.Product.Category.Translations.Single(text => text.Language == language).Name
                    : null,
                row.Product.WarrantyMonths,
                row.Product.Specs,
            })
            .ToListAsync(cancellationToken);

        var byId = rows.ToDictionary(row => row.Card.Id);
        List<ProductCompareDto> result = new(rows.Count);
        foreach (var id in ids)
        {
            if (byId.TryGetValue(id, out var row))
            {
                var card = ToCardDto(row.Card);
                result.Add(new ProductCompareDto(
                    card.Id, card.Sku, card.Name, card.Slug, card.ImageUrl, row.Brand, row.CategoryId, row.CategoryName,
                    card.PriceVnd, card.PriceUsd, card.IsQuoteOnly, card.Sale, row.Card.Stock > 0,
                    row.WarrantyMonths, row.Specs));
            }
        }

        return result;
    }

    public async Task<CatalogFiltersDto> GetFiltersAsync(
        CatalogFiltersQuery query, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var products = await FilterBaseAsync(query.CategoryId, query.Search, query.OnSale, now, cancellationToken);

        var brandRows = await products
            .Where(product => product.Brand!.IsActive)
            .GroupBy(product => new { product.BrandId, product.Brand!.Name, product.Brand.LogoPath })
            .Select(group => new { group.Key.BrandId, group.Key.Name, group.Key.LogoPath, Count = group.Count() })
            .OrderBy(row => row.Name)
            .ThenBy(row => row.BrandId)
            .ToListAsync(cancellationToken);

        List<BrandFilterOptionDto> brands =
        [
            .. brandRows.Select(row => new BrandFilterOptionDto(row.BrandId, row.Name, row.Count, row.LogoPath)),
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

        return [.. categories.Select(ToCategoryDto)];
    }

    public async Task<IReadOnlyDictionary<int, ProductCardWithStockDto>> GetCardsWithStockAsync(
        IReadOnlyCollection<int> productIds, Language language, int? resellerLevel, CancellationToken cancellationToken)
    {
        var ids = productIds.Distinct().ToArray();
        if (ids.Length == 0)
        {
            return new Dictionary<int, ProductCardWithStockDto>();
        }

        var now = timeProvider.GetUtcNow();
        var products = context.Products.AsNoTracking()
            .Where(product => product.IsActive && ids.Contains(product.Id));
        var rows = await ProductsWithCards(products, language, now)
            .AsSplitQuery()
            .Select(row => new
            {
                row.Card,
                ResellerPrices = row.Product.ResellerPrices.Where(price => price.Level == resellerLevel)
                    .Select(price => new ProductResellerPriceDto(price.CurrencyCode, price.Level, price.Price)).ToArray(),
                Tiers = row.Product.PriceTiers
                    .Select(t => new ProductPriceTierDto(t.CurrencyCode, t.MinQuantity, t.Price)).ToArray()
            })
            .ToListAsync(cancellationToken);
        return rows.ToDictionary(row => row.Card.Id,
            row => new ProductCardWithStockDto(ToCardDto(row.Card), row.Card.Stock, row.Card.WarrantyMonths)
            {
                ResellerPrices = row.ResellerPrices,
                PriceTiers = row.Tiers
            });
    }

    public async Task<IReadOnlyDictionary<int, IReadOnlyDictionary<string, string[]>>> GetSpecsAsync(
        IReadOnlyCollection<int> productIds, CancellationToken cancellationToken)
    {
        var ids = productIds.Distinct().ToArray();
        if (ids.Length == 0)
        {
            return new Dictionary<int, IReadOnlyDictionary<string, string[]>>();
        }

        var rows = await context.Products.AsNoTracking()
            .Where(product => product.IsActive && ids.Contains(product.Id))
            .Select(product => new { product.Id, product.Specs })
            .ToListAsync(cancellationToken);
        return rows.ToDictionary(row => row.Id, row => (IReadOnlyDictionary<string, string[]>)row.Specs);
    }

    public async Task<IReadOnlyList<ProductCardDto>> GetBestSellersAsync(
        Language language, int count, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var since = now.AddDays(-90);

        var topIds = await context.OrderItems
            .AsNoTracking()
            .Join(
                context.Orders.AsNoTracking()
                    .Where(order => order.Status != OrderStatus.Cancelled && order.CreatedAt >= since),
                item => item.OrderId,
                order => order.Id,
                (item, _) => item)
            .Where(item => item.Product!.IsActive)
            .GroupBy(item => item.ProductId)
            .Select(group => new { ProductId = group.Key, Sold = group.Sum(item => item.Quantity) })
            .OrderByDescending(row => row.Sold)
            .ThenByDescending(row => row.ProductId)
            .Take(count)
            .Select(row => row.ProductId)
            .ToListAsync(cancellationToken);

        if (topIds.Count == 0)
        {
            return [];
        }

        var products = context.Products.AsNoTracking()
            .Where(product => product.IsActive && topIds.Contains(product.Id));
        var rows = await ProjectCardRowsAsync(products, language, now, cancellationToken);
        var cardsById = rows.ToDictionary(row => row.Id, ToCardDto);

        List<ProductCardDto> result = new(topIds.Count);
        foreach (var id in topIds)
        {
            if (cardsById.TryGetValue(id, out var card))
            {
                result.Add(card);
            }
        }

        return result;
    }

    public async Task<IReadOnlyList<OrderProductOptionDto>> SearchOrderProductsAsync(
        string? search, Language language, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var products = context.Products.AsNoTracking().Where(product => product.IsActive);

        foreach (var word in SearchText.Normalize(search ?? string.Empty)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Distinct(StringComparer.Ordinal)
            .Take(MaxSearchWords))
        {
            var compactWord = word.Replace("-", string.Empty, StringComparison.Ordinal);
            var useCompactWord = compactWord.Length > 0;
            products = products.Where(product =>
                product.Sku.Contains(word)
                || (useCompactWord && product.Sku.Replace("-", string.Empty).Contains(compactWord))
                || product.Translations.Any(text => text.SearchName.Contains(word)));
        }

        var rows = await ProjectCardRowsAsync(
            products.OrderByDescending(product => product.Id).Take(20),
            language,
            now,
            cancellationToken);

        return [.. rows.Select(ToOrderProductOptionDto)];
    }

    public async Task<IReadOnlyList<ProductCardDto>> GetCardsBySkusAsync(string[] skus, Language language, CancellationToken cancellationToken)
    {
        if (skus.Length == 0) return [];
        var products = context.Products.AsNoTracking().Where(p => p.IsActive && skus.Contains(p.Sku));
        return await ProjectCardsAsync(products, language, timeProvider.GetUtcNow(), cancellationToken);
    }

    public async Task<SitemapDto> GetSitemapAsync(CancellationToken cancellationToken)
    {
        var categoryRows = await context.Categories.AsNoTracking()
            .Where(category => category.IsActive)
            .OrderBy(category => category.SortOrder)
            .ThenBy(category => category.Id)
            .Select(category => new
            {
                Vi = category.Translations.Single(text => text.Language == Language.Vi).Slug,
                En = category.Translations.Single(text => text.Language == Language.En).Slug,
            })
            .ToListAsync(cancellationToken);

        var productRows = await context.Products.AsNoTracking()
            .Where(product => product.IsActive)
            .OrderByDescending(product => product.Id)
            .Select(product => new
            {
                Vi = product.Translations.Single(text => text.Language == Language.Vi).Slug,
                En = product.Translations.Single(text => text.Language == Language.En).Slug,
            })
            .ToListAsync(cancellationToken);

        var articles = await context.Articles.Where(a => a.IsPublished).OrderByDescending(a => a.Id)
            .Select(a => new SitemapSlugDto(
                a.Translations.Single(t => t.Language == Language.Vi).Slug,
                a.Translations.Single(t => t.Language == Language.En).Slug))
            .ToListAsync(cancellationToken);

        return new SitemapDto(
            [.. categoryRows.Select(row => new SitemapSlugDto(row.Vi, row.En))],
            [.. productRows.Select(row => new SitemapSlugDto(row.Vi, row.En))], articles);
    }

    private static CatalogCategoryDto ToCategoryDto(Category category)
    {
        return new(category.Id, CategoryTextIn(category, Language.Vi), CategoryTextIn(category, Language.En));

        static CategoryText CategoryTextIn(Category item, Language language)
        {
            var translation = item.Translations.Single(text => text.Language == language);
            return new(translation.Name, translation.Slug);
        }
    }

    private static async Task<List<ProductCardDto>> ProjectCardsAsync(
        IQueryable<Product> products, Language language, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var rows = await ProjectCardRowsAsync(products, language, now, cancellationToken);
        return [.. rows.Select(ToCardDto)];
    }

    private static Task<List<ProductCardRow>> ProjectCardRowsAsync(
        IQueryable<Product> products, Language language, DateTimeOffset now, CancellationToken cancellationToken) =>
        ProductsWithCards(products, language, now).Select(row => row.Card).ToListAsync(cancellationToken);

    private static IQueryable<ProductWithCard> ProductsWithCards(
        IQueryable<Product> products, Language language, DateTimeOffset now) =>
        products.Select(product => new ProductWithCard
        {
            Product = product,
            Card = new ProductCardRow
            {
                Id = product.Id,
                Sku = product.Sku,
                Name = product.Translations.Single(text => text.Language == language).Name,
                Slug = product.Translations.Single(text => text.Language == language).Slug,
                ImageUrl = product.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                    .Select(image => image.Url).FirstOrDefault(),
                PriceVnd = product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Vnd)
                    .Select(price => (decimal?)price.Price).FirstOrDefault(),
                PriceUsd = product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Usd)
                    .Select(price => (decimal?)price.Price).FirstOrDefault(),
                IsQuoteOnly = product.IsQuoteOnly,
                Stock = product.Stock,
                WarrantyMonths = product.WarrantyMonths,
                Sale = product.Discounts
                    .Where(discount => discount.StartAt <= now && discount.EndAt > now)
                    .OrderBy(discount => discount.Id)
                    .Select(discount => new ActiveSale(discount.Percent, discount.EndAt))
                    .FirstOrDefault(),
            },
        });

    private static ProductCardDto ToCardDto(ProductCardRow row)
    {
        var priceVnd = row.IsQuoteOnly ? null : row.PriceVnd;
        var priceUsd = row.IsQuoteOnly ? null : row.PriceUsd;
        return new ProductCardDto(
            row.Id,
            row.Sku,
            row.Name,
            row.Slug,
            row.ImageUrl,
            priceVnd,
            priceUsd,
            row.IsQuoteOnly,
            ToSaleDto(row.IsQuoteOnly, priceVnd, priceUsd, row.Sale));
    }

    private static OrderProductOptionDto ToOrderProductOptionDto(ProductCardRow row)
    {
        var priceVnd = row.IsQuoteOnly ? null : row.PriceVnd;
        var priceUsd = row.IsQuoteOnly ? null : row.PriceUsd;
        var sale = ToSaleDto(row.IsQuoteOnly, priceVnd, priceUsd, row.Sale);
        return new OrderProductOptionDto(
            row.Id,
            row.Sku,
            row.Name,
            row.IsQuoteOnly,
            priceVnd,
            priceUsd,
            sale is not null && priceVnd is { } vnd && sale.PriceVnd < vnd ? sale.PriceVnd : null,
            sale is not null && priceUsd is { } usd && sale.PriceUsd < usd ? sale.PriceUsd : null,
            row.Stock);
    }

    private static ProductText ProductTextIn(Product product, Language language)
    {
        var translation = product.Translations.Single(text => text.Language == language);
        return new(translation.Name, translation.Slug, translation.Description, translation.Compatibility);
    }

    private static ProductSaleDto? ToSaleDto(
        bool isQuoteOnly, decimal? priceVnd, decimal? priceUsd, ActiveSale? sale) =>
        !isQuoteOnly && sale is not null && priceVnd is { } vnd && priceUsd is { } usd
            ? new ProductSaleDto(
                sale.Percent,
                sale.EndAt,
                SalePrice.Calculate(CurrencyCode.Vnd, vnd, sale.Percent),
                SalePrice.Calculate(CurrencyCode.Usd, usd, sale.Percent))
            : null;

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

    private sealed record ActiveSale(int Percent, DateTimeOffset EndAt);

    private sealed class ProductWithCard
    {
        public required Product Product { get; init; }

        public required ProductCardRow Card { get; init; }
    }

    private sealed class ProductCardRow
    {
        public int Id { get; init; }

        public required string Sku { get; init; }

        public required string Name { get; init; }

        public required string Slug { get; init; }

        public string? ImageUrl { get; init; }

        public decimal? PriceVnd { get; init; }

        public decimal? PriceUsd { get; init; }

        public bool IsQuoteOnly { get; init; }

        public int Stock { get; init; }

        public int WarrantyMonths { get; init; }

        public ActiveSale? Sale { get; init; }
    }

    private sealed class SpecPair
    {
        public int ProductId { get; init; }

        public string SpecValue { get; init; } = string.Empty;
    }
}
