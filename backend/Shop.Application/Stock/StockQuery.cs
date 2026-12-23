using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Stock;

public sealed record StockQuery : StockPageQuery
{
    public string? Search { get; init; }

    public bool LowStock { get; init; }

    /// <summary>The stock page and the unpaged daily email use the same rule and ordering.</summary>
    public IQueryable<StockItemDto> SelectItems(IQueryable<Product> products)
    {
        foreach (var word in SearchText.Normalize(Search ?? string.Empty).Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            products = products.Where(product => product.Sku.Contains(word)
                || product.Translations.Any(text => text.SearchName.Contains(word)));
        }

        var items = products.Select(product => new
        {
            Product = product,
            IsLowStock = product.IsActive && product.LowStockLevel != null && product.Stock <= product.LowStockLevel,
        });
        var ordered = LowStock
            ? items.Where(item => item.IsLowStock)
                .OrderBy(item => item.Product.Stock - item.Product.LowStockLevel).ThenBy(item => item.Product.Sku)
            : items.OrderBy(item => item.Product.Sku);

        return ordered.Select(item => new StockItemDto(
            item.Product.Id,
            item.Product.Sku,
            item.Product.Translations.Single(text => text.Language == Language.Vi).Name,
            item.Product.Stock,
            item.Product.IsActive,
            item.Product.TracksSerials,
            item.Product.LowStockLevel,
            item.IsLowStock));
    }
}
