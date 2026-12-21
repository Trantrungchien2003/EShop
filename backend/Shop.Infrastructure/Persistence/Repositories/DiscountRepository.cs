using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Discounts;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Repositories;

public class DiscountRepository(ShopDbContext context) : IDiscountRepository
{
    public async Task<PagedResult<DiscountDto>> SearchAsync(
        DiscountQuery query, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var matches = QueryDiscounts();

        matches = query.Status switch
        {
            DiscountStatus.Upcoming => matches.Where(item => item.Discount.StartAt > now),
            DiscountStatus.Running => matches.Where(item => item.Discount.StartAt <= now && item.Discount.EndAt > now),
            DiscountStatus.Ended => matches.Where(item => item.Discount.EndAt <= now),
            _ => matches,
        };

        foreach (var word in SearchText.Normalize(query.Search ?? string.Empty)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            matches = matches.Where(item => item.Product.Sku.Contains(word)
                || item.Product.Translations.Any(text => text.SearchName.Contains(word)));
        }

        var totalCount = await matches.CountAsync(cancellationToken);
        var ordered = query.Status switch
        {
            DiscountStatus.Running => matches.OrderBy(item => item.Discount.EndAt).ThenBy(item => item.Discount.Id),
            DiscountStatus.Upcoming => matches.OrderBy(item => item.Discount.StartAt).ThenBy(item => item.Discount.Id),
            DiscountStatus.Ended => matches.OrderByDescending(item => item.Discount.EndAt)
                .ThenBy(item => item.Discount.Id),
            _ => matches.OrderByDescending(item => item.Discount.StartAt).ThenBy(item => item.Discount.Id),
        };

        var rows = await ProjectRows(ordered.Skip((query.Page - 1) * query.PageSize).Take(query.PageSize))
            .ToListAsync(cancellationToken);

        List<DiscountDto> items = [.. rows.Select(row => ToDto(row, now))];
        return new(items, totalCount, query.Page, query.PageSize);
    }

    public async Task<DiscountDto?> GetAsync(int id, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var row = await ProjectRows(QueryDiscounts().Where(item => item.Discount.Id == id))
            .SingleOrDefaultAsync(cancellationToken);
        return row is null ? null : ToDto(row, now);
    }

    public async Task<IReadOnlyList<Product>> FindProductsAsync(
        IReadOnlyCollection<int> ids, CancellationToken cancellationToken) =>
        await context.Products
            .Include(product => product.Prices)
            .Where(product => ids.Contains(product.Id))
            .ToListAsync(cancellationToken);

    public async Task<(ProductDiscount Discount, Product Product)?> FindWithProductAsync(
        int id, CancellationToken cancellationToken)
    {
        // The product comes first: its version then also covers changes made to the sale after this moment.
        var product = await context.Products
            .Include(item => item.Prices)
            .SingleOrDefaultAsync(item => item.Discounts.Any(sale => sale.Id == id), cancellationToken);
        if (product is null)
        {
            return null;
        }

        var discount = await context.ProductDiscounts.SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        return discount is null ? null : (discount, product);
    }

    public async Task<HashSet<int>> FindOverlappingProductIdsAsync(
        IReadOnlyCollection<int> productIds,
        DateTimeOffset startAt,
        DateTimeOffset endAt,
        int? exceptDiscountId,
        CancellationToken cancellationToken)
    {
        if (productIds.Count == 0)
        {
            return [];
        }

        var ids = await context.ProductDiscounts
            .AsNoTracking()
            .Where(discount => productIds.Contains(discount.ProductId)
                && discount.Id != exceptDiscountId
                && discount.StartAt < endAt
                && startAt < discount.EndAt)
            .Select(discount => discount.ProductId)
            .Distinct()
            .ToListAsync(cancellationToken);
        return [.. ids];
    }

    // SQL Server checks and renews Products.Version only when the product row itself is updated.
    public void TouchProduct(Product product) =>
        context.Entry(product).Property(item => item.Sku).IsModified = true;

    public void Remove(ProductDiscount discount) => context.ProductDiscounts.Remove(discount);

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
        }
        catch (Exception exception) when (exception is DbUpdateConcurrencyException or DuplicateValueException)
        {
            throw new OutdatedVersionException("The product was changed after it was opened.", exception);
        }
    }

    private IQueryable<DiscountJoin> QueryDiscounts() =>
        from discount in context.ProductDiscounts.AsNoTracking()
        join product in context.Products.AsNoTracking() on discount.ProductId equals product.Id
        select new DiscountJoin { Discount = discount, Product = product };

    private static IQueryable<DiscountRow> ProjectRows(IQueryable<DiscountJoin> query) =>
        query.Select(item => new DiscountRow
        {
            Discount = item.Discount,
            Sku = item.Product.Sku,
            ProductName = item.Product.Translations.Single(text => text.Language == Language.Vi).Name,
            ImageUrl = item.Product.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                .Select(image => image.Url).FirstOrDefault(),
            PriceVnd = item.Product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Vnd)
                .Select(price => (decimal?)price.Price).FirstOrDefault(),
            PriceUsd = item.Product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Usd)
                .Select(price => (decimal?)price.Price).FirstOrDefault(),
        });

    private static DiscountDto ToDto(DiscountRow row, DateTimeOffset now) =>
        new(
            row.Discount.Id,
            row.Discount.ProductId,
            row.Sku,
            row.ProductName,
            row.ImageUrl,
            row.Discount.Percent,
            row.Discount.StartAt,
            row.Discount.EndAt,
            row.Discount.StatusAt(now),
            row.PriceVnd,
            row.PriceUsd,
            row.PriceVnd is { } vnd ? SalePrice.Calculate(CurrencyCode.Vnd, vnd, row.Discount.Percent) : null,
            row.PriceUsd is { } usd ? SalePrice.Calculate(CurrencyCode.Usd, usd, row.Discount.Percent) : null);

    private sealed class DiscountJoin
    {
        public required ProductDiscount Discount { get; init; }

        public required Product Product { get; init; }
    }

    private sealed class DiscountRow
    {
        public required ProductDiscount Discount { get; init; }

        public required string Sku { get; init; }

        public required string ProductName { get; init; }

        public string? ImageUrl { get; init; }

        public decimal? PriceVnd { get; init; }

        public decimal? PriceUsd { get; init; }
    }
}
