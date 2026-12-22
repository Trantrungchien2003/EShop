using Shop.Application.Products;

namespace Shop.Application.Categories;

/// <summary>Builds the category menu in display order using the public catalog queries.</summary>
public class CategoryMenuService(ICatalogRepository catalog)
{
    public async Task<IReadOnlyList<CategoryMenuDto>> GetMenuAsync(
        CategoryMenuQuery query, CancellationToken cancellationToken)
    {
        var categories = await catalog.GetCategoriesAsync(cancellationToken);
        var menu = new List<CategoryMenuDto>(categories.Count);
        foreach (var category in categories)
        {
            var filters = await catalog.GetFiltersAsync(
                new CatalogFiltersQuery { CategoryId = category.Id }, cancellationToken);
            var newestQuery = new CatalogQuery
            {
                Language = query.Language,
                CategoryId = category.Id,
                Currency = query.Currency,
                Sort = CatalogSort.Newest,
                Page = 1,
                PageSize = query.Count,
            };
            var newest = await catalog.SearchAsync(newestQuery, cancellationToken);
            ProductCardDto? cheapest = null;
            if (newest.TotalCount > 0)
            {
                var byPrice = await catalog.SearchAsync(
                    newestQuery with { Sort = CatalogSort.PriceAsc, PageSize = 1 }, cancellationToken);
                cheapest = byPrice.Items.Count > 0 ? byPrice.Items[0] : null;
            }

            menu.Add(new CategoryMenuDto(category.Id, newest.TotalCount, filters, newest.Items, cheapest));
        }

        return menu;
    }
}
