using Microsoft.EntityFrameworkCore;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Tests.Infrastructure.Persistence;

public class ShopDbContextTests(DatabaseFixture database) : IClassFixture<DatabaseFixture>
{
    [Fact]
    public void MigrationsMatchTheModel()
    {
        using var context = database.CreateContext();

        Assert.False(context.Database.HasPendingModelChanges());
    }

    [Fact]
    public async Task EveryDecimalColumnHasPrecision18And2Async()
    {
        await using var context = database.CreateContext();

        var wrongColumns = await context.Database.SqlQuery<string>(
            $"""
            SELECT TABLE_NAME + '.' + COLUMN_NAME AS Value FROM INFORMATION_SCHEMA.COLUMNS
            WHERE DATA_TYPE IN ('money', 'float', 'real', 'numeric')
               OR (DATA_TYPE = 'decimal' AND NOT (NUMERIC_PRECISION = 18 AND NUMERIC_SCALE = 2))
            """).ToListAsync();

        Assert.Empty(wrongColumns);
    }

    [Fact]
    public async Task ProductIsSavedWithAllItsDataAsync()
    {
        var product = CreateProduct();
        product.IsQuoteOnly = true;
        product.Specs["connectivity"] = ["USB", "LAN"];
        product.Prices.Add(new ProductPrice { CurrencyCode = CurrencyCode.Vnd, Price = 2_590_000m });
        product.Prices.Add(new ProductPrice { CurrencyCode = CurrencyCode.Usd, Price = 99.99m });
        product.Images.Add(new ProductImage { Url = "/images/printer.jpg", SortOrder = 1 });
        product.Downloads.Add(new Download { FileName = "driver.zip", SizeBytes = 1024, Title = "Driver", Url = "/downloads/driver.zip" });
        await SaveAsync(product);

        await using var context = database.CreateContext();
        var saved = await context.Products
            .Include(item => item.Prices).Include(item => item.Translations)
            .Include(item => item.Images).Include(item => item.Downloads)
            .AsSplitQuery()
            .SingleAsync(item => item.Id == product.Id);

        Assert.True(saved.IsQuoteOnly);
        Assert.Equal(["USB", "LAN"], saved.Specs["connectivity"]);
        Assert.Equal(2_590_000m, saved.Prices.Single(price => price.CurrencyCode == CurrencyCode.Vnd).Price);
        Assert.Equal(99.99m, saved.Prices.Single(price => price.CurrencyCode == CurrencyCode.Usd).Price);
        Assert.Equal(2, saved.Translations.Count);
        Assert.Single(saved.Images);
        Assert.Single(saved.Downloads);
    }

    [Fact]
    public async Task ChangeInsideSpecsIsSavedAsync()
    {
        var product = CreateProduct();
        await SaveAsync(product);

        await using (var context = database.CreateContext())
        {
            var loaded = await context.Products.SingleAsync(item => item.Id == product.Id);
            loaded.Specs["paperWidth"] = ["80mm"];
            await context.SaveChangesAsync();
        }

        await using var check = database.CreateContext();
        var saved = await check.Products.SingleAsync(item => item.Id == product.Id);
        Assert.Equal(["80mm"], saved.Specs["paperWidth"]);
    }

    [Theory]
    [InlineData("may in t")]
    [InlineData("MÁY IN")]
    [InlineData("nhiệt")]
    public async Task SearchNameFindsVietnameseTextAsync(string typed)
    {
        var product = CreateProduct();
        product.Translations.Single(item => item.Language == Language.Vi).Name = "Máy in thermal nhiệt";
        await SaveAsync(product);
        var term = SearchText.Normalize(typed);

        await using var context = database.CreateContext();
        Assert.True(await context.ProductTranslations
            .AnyAsync(item => item.ProductId == product.Id && item.SearchName.Contains(term)));
    }

    [Fact]
    public async Task DuplicateSkuIsRejectedAsync()
    {
        var first = CreateProduct();
        await SaveAsync(first);
        var second = CreateProduct();
        second.Sku = first.Sku;

        await Assert.ThrowsAsync<DbUpdateException>(() => SaveAsync(second));
    }

    [Fact]
    public async Task DuplicateSlugInTheSameLanguageIsRejectedAsync()
    {
        var first = CreateProduct();
        await SaveAsync(first);
        var second = CreateProduct();
        second.Translations.Single(item => item.Language == Language.Vi).Slug =
            first.Translations.Single(item => item.Language == Language.Vi).Slug;

        await Assert.ThrowsAsync<DbUpdateException>(() => SaveAsync(second));
    }

    [Fact]
    public async Task NegativeStockIsRejectedAsync()
    {
        var product = CreateProduct();
        await using var context = database.CreateContext();
        context.Add(product);
        context.Entry(product).Property(item => item.Stock).CurrentValue = -1;

        await Assert.ThrowsAsync<DbUpdateException>(() => context.SaveChangesAsync());
    }

    private static Product CreateProduct()
    {
        var key = Guid.NewGuid().ToString("N");
        var category = new Category();
        category.Translations.Add(new CategoryTranslation { Language = Language.Vi, Name = "Máy in", Slug = $"may-in-{key}" });
        return new Product
        {
            Sku = key,
            Brand = new Brand { Name = "Xprinter", Slug = $"xprinter-{key}" },
            Category = category,
            Translations =
            {
                new ProductTranslation { Language = Language.Vi, Name = "Máy in nhiệt", Slug = $"may-in-nhiet-{key}" },
                new ProductTranslation { Language = Language.En, Name = "Thermal printer", Slug = $"thermal-printer-{key}" },
            },
        };
    }

    private async Task SaveAsync(Product product)
    {
        await using var context = database.CreateContext();
        context.Add(product);
        await context.SaveChangesAsync();
    }
}
