using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Infrastructure.Persistence.Repositories;

public class ProductRepository(ShopDbContext context) : IProductRepository
{
    public async Task<bool> HasSerialTrackingDependenciesAsync(int id, CancellationToken cancellationToken) =>
        await context.Serials.AnyAsync(serial => serial.ProductId == id && serial.Status == SerialStatus.InStock, cancellationToken)
        || await context.Orders.AnyAsync(order => order.Status == OrderStatus.Confirmed
            && order.Items.Any(item => item.ProductId == id), cancellationToken);

    public async Task<PagedResult<ProductSummaryDto>> SearchAsync(
        ProductQuery query, CancellationToken cancellationToken)
    {
        var matches = Filter(query);
        var totalCount = await matches.CountAsync(cancellationToken);
        var items = await matches
            .OrderByDescending(product => product.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(product => new ProductSummaryDto(
                product.Id,
                product.Sku,
                product.Translations.Single(text => text.Language == Language.Vi).Name,
                product.Category!.Translations.Single(text => text.Language == Language.Vi).Name,
                product.Brand!.Name,
                product.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                    .Select(image => image.Url).FirstOrDefault(),
                product.Stock,
                product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Vnd)
                    .Select(price => (decimal?)price.Price).FirstOrDefault(),
                product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Usd)
                    .Select(price => (decimal?)price.Price).FirstOrDefault(),
                product.IsQuoteOnly,
                product.IsActive))
            .ToListAsync(cancellationToken);
        return new(items, totalCount, query.Page, query.PageSize);
    }

    public Task<Product?> FindAsync(int id, CancellationToken cancellationToken) =>
        context.Products
            .Include(product => product.Translations)
            .Include(product => product.Prices)
            .Include(product => product.PriceTiers)
            .Include(product => product.ResellerPrices)
            .Include(product => product.Images)
            .Include(product => product.Downloads)
            .Include(product => product.Accessories)
                .ThenInclude(item => item.Accessory!)
                    .ThenInclude(accessory => accessory.Translations)
            .Include(product => product.Accessories)
                .ThenInclude(item => item.Accessory!)
                    .ThenInclude(accessory => accessory.Images)
            .AsSplitQuery()
            .SingleOrDefaultAsync(product => product.Id == id, cancellationToken);

    public Task<Product?> FindWithAccessoriesAsync(int id, CancellationToken cancellationToken) =>
        context.Products
            .Include(product => product.Accessories)
            .SingleOrDefaultAsync(product => product.Id == id, cancellationToken);

    public Task<Dictionary<int, ProductAccessoryDto>> FindAccessoryDtosAsync(
        IReadOnlyCollection<int> ids, CancellationToken cancellationToken) =>
        context.Products
            .AsNoTracking()
            .Where(product => ids.Contains(product.Id))
            .Select(product => new ProductAccessoryDto(
                product.Id,
                product.Sku,
                product.Translations.Single(text => text.Language == Language.Vi).Name,
                product.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                    .Select(image => image.Url).FirstOrDefault(),
                product.IsActive))
            .ToDictionaryAsync(item => item.Id, cancellationToken);

    public async Task<IReadOnlyList<Product>> FindBySkusAsync(
        IReadOnlyCollection<string> skus, CancellationToken cancellationToken) =>
        await context.Products
            .Include(product => product.Translations)
            .Include(product => product.Prices)
            .Include(product => product.PriceTiers)
            .Include(product => product.ResellerPrices)
            .AsSplitQuery()
            .Where(product => skus.Contains(product.Sku))
            .ToListAsync(cancellationToken);

    public Task<Dictionary<(Language Language, string Slug), int>> GetSlugOwnersAsync(
        CancellationToken cancellationToken) =>
        context.ProductTranslations
            .Select(text => new { text.Language, text.Slug, text.ProductId })
            .ToDictionaryAsync(text => (text.Language, text.Slug), text => text.ProductId, cancellationToken);

    public Task<bool> IsSkuTakenAsync(string sku, int? exceptId, CancellationToken cancellationToken) =>
        context.Products.AnyAsync(product => product.Sku == sku && product.Id != exceptId, cancellationToken);

    public Task<bool> IsSlugTakenAsync(
        Language language, string slug, int? exceptId, CancellationToken cancellationToken) =>
        context.ProductTranslations.AnyAsync(
            translation => translation.Language == language
                && translation.Slug == slug
                && translation.ProductId != exceptId,
            cancellationToken);

    public Task<bool> HasSaleEndingAfterAsync(int id, DateTimeOffset time, CancellationToken cancellationToken) =>
        context.ProductDiscounts.AnyAsync(
            discount => discount.ProductId == id && discount.EndAt > time, cancellationToken);

    public Task<string?> FindDownloadFileNameAsync(string url, CancellationToken cancellationToken) =>
        context.Downloads.Where(download => download.Url == url)
            .Select(download => download.FileName)
            .FirstOrDefaultAsync(cancellationToken);

    public void Add(Product product) => context.Products.Add(product);

    public void RequireVersion(Product product, byte[] version)
    {
        var entry = context.Entry(product);
        entry.Property(item => item.Version).OriginalValue = version;

        // SQL Server only gives a new version to a row that is updated, and texts and prices are other tables.
        entry.Property(item => item.Sku).IsModified = true;
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The product was changed after it was opened.", exception);
        }
    }

    public async Task SaveAccessoryChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
        }
        catch (Exception exception) when (exception is DbUpdateConcurrencyException or DuplicateValueException)
        {
            throw new OutdatedVersionException("The accessories were changed after they were opened.", exception);
        }
    }

    private IQueryable<Product> Filter(ProductQuery query)
    {
        var products = context.Products.AsNoTracking();
        if (query.CategoryId is { } categoryId)
        {
            products = products.Where(product => product.CategoryId == categoryId);
        }

        if (query.BrandId is { } brandId)
        {
            products = products.Where(product => product.BrandId == brandId);
        }

        if (query.IsActive is { } isActive)
        {
            products = products.Where(product => product.IsActive == isActive);
        }

        foreach (var word in SearchText.Normalize(query.Search ?? string.Empty)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            products = products.Where(product => product.Sku.Contains(word)
                || product.Translations.Any(text => text.SearchName.Contains(word)));
        }

        return products;
    }
}
