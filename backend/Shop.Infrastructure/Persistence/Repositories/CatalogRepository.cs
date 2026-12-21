using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Repositories;

public class CatalogRepository(ShopDbContext context, TimeProvider timeProvider) : ICatalogRepository
{
    public async Task<PagedResult<ProductCardDto>> SearchAsync(
        CatalogQuery query, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var products = context.Products.AsNoTracking().Where(product => product.IsActive);
        var totalCount = await products.CountAsync(cancellationToken);
        var rows = await products
            .OrderByDescending(product => product.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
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
}
