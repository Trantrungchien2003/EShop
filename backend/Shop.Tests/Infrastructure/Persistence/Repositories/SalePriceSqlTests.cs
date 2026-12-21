using Microsoft.EntityFrameworkCore;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence.Repositories;

namespace Shop.Tests.Infrastructure.Persistence.Repositories;

public class SalePriceSqlTests(DatabaseFixture database) : IClassFixture<DatabaseFixture>
{
    private static readonly decimal[] _vndPrices = [600m, 1_400m, 1_290_500m, 999_999_999m];

    private static readonly decimal[] _usdPrices = [0.01m, 9.99m, 52m, 1_234.55m, 0.03m];

    private static readonly int[] _percents = [1, 10, 33, 50, 99];

    [Fact]
    public async Task EffectivePriceInSqlMatchesSalePriceCalculateAsync()
    {
        var now = DateTimeOffset.UtcNow;
        var key = Guid.NewGuid().ToString("N");
        Dictionary<int, decimal?> expectedVnd = [];
        Dictionary<int, decimal?> expectedUsd = [];

        await using (var setup = database.CreateContext())
        {
            var category = new Category
            {
                Translations =
                {
                    new CategoryTranslation { Language = Language.Vi, Name = key, Slug = key },
                    new CategoryTranslation { Language = Language.En, Name = key, Slug = key },
                },
            };
            var brand = new Brand { Name = key, Slug = key };
            setup.AddRange(category, brand);
            await setup.SaveChangesAsync();

            List<(Product Product, decimal? ExpectedVnd, decimal? ExpectedUsd)> seeded = [];
            var index = 0;
            foreach (var percent in _percents)
            {
                for (var priceIndex = 0; priceIndex < _usdPrices.Length; priceIndex++)
                {
                    var vnd = _vndPrices[priceIndex % _vndPrices.Length];
                    var usd = _usdPrices[priceIndex];
                    var product = new Product
                    {
                        Sku = $"SQLP-{++index:D3}-{key[..6]}",
                        CategoryId = category.Id,
                        BrandId = brand.Id,
                        Prices =
                        {
                            new ProductPrice { CurrencyCode = CurrencyCode.Vnd, Price = vnd },
                            new ProductPrice { CurrencyCode = CurrencyCode.Usd, Price = usd },
                        },
                        Discounts =
                        {
                            new ProductDiscount
                            {
                                Percent = percent,
                                StartAt = now.AddHours(-1),
                                EndAt = now.AddHours(1),
                            },
                        },
                    };
                    setup.Products.Add(product);
                    seeded.Add((
                        product,
                        SalePrice.Calculate(CurrencyCode.Vnd, vnd, percent),
                        SalePrice.Calculate(CurrencyCode.Usd, usd, percent)));
                }
            }

            var regular = new Product
            {
                Sku = $"SQLP-REG-{key[..6]}",
                CategoryId = category.Id,
                BrandId = brand.Id,
                Prices =
                {
                    new ProductPrice { CurrencyCode = CurrencyCode.Vnd, Price = 1_290_500m },
                    new ProductPrice { CurrencyCode = CurrencyCode.Usd, Price = 52m },
                },
            };
            var quoteOnly = new Product
            {
                Sku = $"SQLP-Q-{key[..6]}",
                CategoryId = category.Id,
                BrandId = brand.Id,
                IsQuoteOnly = true,
            };
            setup.AddRange(regular, quoteOnly);
            seeded.Add((regular, 1_290_500m, 52m));
            seeded.Add((quoteOnly, null, null));

            await setup.SaveChangesAsync();
            foreach (var (product, vnd, usd) in seeded)
            {
                expectedVnd[product.Id] = vnd;
                expectedUsd[product.Id] = usd;
            }
        }

        var ids = expectedVnd.Keys.ToArray();
        await using var queryContext = database.CreateContext();

        var actualVnd = await queryContext.Products.AsNoTracking()
            .Where(product => ids.Contains(product.Id))
            .WithEffectivePrice(CurrencyCode.Vnd, now)
            .Select(item => new { item.Product.Id, item.EffectivePrice })
            .ToDictionaryAsync(item => item.Id, item => item.EffectivePrice);

        var actualUsd = await queryContext.Products.AsNoTracking()
            .Where(product => ids.Contains(product.Id))
            .WithEffectivePrice(CurrencyCode.Usd, now)
            .Select(item => new { item.Product.Id, item.EffectivePrice })
            .ToDictionaryAsync(item => item.Id, item => item.EffectivePrice);

        foreach (var id in ids)
        {
            Assert.Equal(expectedVnd[id], actualVnd[id]);
            Assert.Equal(expectedUsd[id], actualUsd[id]);
        }
    }
}
