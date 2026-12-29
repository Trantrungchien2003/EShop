using Microsoft.EntityFrameworkCore;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Chats.Checks;

public sealed record ChatCheckProduct(
    string Sku, string NameVi, string NameEn, bool IsQuoteOnly, ChatCheckProduct.Price? Vnd, ChatCheckProduct.Price? Usd,
    IReadOnlyDictionary<string, string[]> Specs, int WarrantyMonths, int Stock, int? DiscountPercent = null,
    string[]? CategorySlugs = null, string? Description = null)
{
    public sealed record Price(decimal Original, decimal Current);

    internal Price? PriceIn(CurrencyCode currency) => IsQuoteOnly ? null : currency == CurrencyCode.Vnd ? Vnd : Usd;

    internal bool HasSpec(string key, string value) =>
        Specs.TryGetValue(key, out var values) && values.Contains(value, StringComparer.OrdinalIgnoreCase);

    internal static async Task<ChatCheckProduct[]> LoadAsync(ShopDbContext context, DateTimeOffset now)
    {
        var products = await context.Products.AsNoTracking()
            .Where(product => product.IsActive)
            .Include(product => product.Category!).ThenInclude(category => category.Translations)
            .Include(product => product.Prices)
            .Include(product => product.Translations)
            .Include(product => product.Discounts)
            .AsSplitQuery()
            .ToListAsync();
        return [.. products.Select(product => FromProduct(product, now))];
    }

    private static ChatCheckProduct FromProduct(Product product, DateTimeOffset now)
    {
        var sale = product.Discounts.FirstOrDefault(discount => discount.StatusAt(now) == DiscountStatus.Running);

        Price? GetPrice(CurrencyCode currency)
        {
            if (product.IsQuoteOnly || product.Prices.FirstOrDefault(p => p.CurrencyCode == currency) is not { } price)
            {
                return null;
            }

            return new(price.Price, sale is null ? price.Price : SalePrice.Calculate(currency, price.Price, sale.Percent));
        }

        string Name(Language language) => product.Translations.FirstOrDefault(t => t.Language == language)?.Name ?? string.Empty;

        return new(product.Sku, Name(Language.Vi), Name(Language.En), product.IsQuoteOnly,
            GetPrice(CurrencyCode.Vnd), GetPrice(CurrencyCode.Usd), product.Specs, product.WarrantyMonths, product.Stock,
            sale?.Percent, [.. product.Category!.Translations.Select(text => text.Slug)],
            string.Join(" ", product.Translations.Select(text => text.Description)));
    }
}
