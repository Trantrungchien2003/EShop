using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Persistence.Repositories;

public class CatalogRepository(ShopDbContext context) : ICatalogRepository
{
    public async Task<PagedResult<ProductCardDto>> SearchAsync(
        CatalogQuery query, CancellationToken cancellationToken)
    {
        var products = context.Products.AsNoTracking().Where(product => product.IsActive);
        var totalCount = await products.CountAsync(cancellationToken);
        var items = await products
            .OrderByDescending(product => product.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(product => new ProductCardDto(
                product.Id,
                product.Sku,
                product.Translations.Single(text => text.Language == query.Language).Name,
                product.Translations.Single(text => text.Language == query.Language).Slug,
                product.Images.OrderBy(image => image.SortOrder).ThenBy(image => image.Id)
                    .Select(image => image.Url).FirstOrDefault(),
                product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Vnd)
                    .Select(price => (decimal?)price.Price).FirstOrDefault(),
                product.Prices.Where(price => price.CurrencyCode == CurrencyCode.Usd)
                    .Select(price => (decimal?)price.Price).FirstOrDefault(),
                product.IsQuoteOnly))
            .ToListAsync(cancellationToken);
        return new(items, totalCount, query.Page, query.PageSize);
    }
}
