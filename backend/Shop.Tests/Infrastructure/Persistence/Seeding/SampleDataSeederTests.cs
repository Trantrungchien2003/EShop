using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Shop.Domain.Common;
using Shop.Domain.Stock;
using Shop.Infrastructure.Persistence.Seeding;

namespace Shop.Tests.Infrastructure.Persistence.Seeding;

public partial class SampleDataSeederTests(DatabaseFixture database)
    : IClassFixture<DatabaseFixture>, IAsyncLifetime
{
    // Runs before each test: only the first run finds an empty catalog.
    public async Task InitializeAsync()
    {
        await using var context = database.CreateContext();
        await new SampleDataSeeder(context, TimeProvider.System).SeedAsync();
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task SeedingAgainAddsNothingAsync()
    {
        await using var context = database.CreateContext();

        Assert.Equal(0, await new SampleDataSeeder(context, TimeProvider.System).SeedAsync());
        Assert.Equal(33, await context.Products.CountAsync());
    }

    [Fact]
    public async Task PositiveStockHasOneOpeningMovementAsync()
    {
        await using var context = database.CreateContext();
        var products = await context.Products.Include(product => product.StockMovements).ToListAsync();
        Assert.Contains(products, product => product.Stock > 0);
        Assert.All(products, product =>
        {
            Assert.False(product.TracksSerials);
            if (product.Stock == 0)
            {
                Assert.Empty(product.StockMovements);
                return;
            }

            var opening = Assert.Single(product.StockMovements);
            Assert.Equal(StockMovementKind.Opening, opening.Kind);
            Assert.Equal(product.Stock, opening.Quantity);
            Assert.Equal(product.Stock, opening.StockAfter);
            Assert.Null(opening.UserId);
        });
    }

    [Fact]
    public async Task SampleCatalogIsCompleteAndConsistentAsync()
    {
        await using var context = database.CreateContext();
        var products = await context.Products.AsNoTracking()
            .Include(product => product.Translations).Include(product => product.Prices)
            .Include(product => product.Images).Include(product => product.Discounts)
            .AsSplitQuery()
            .ToListAsync();
        var categories = await context.Categories.AsNoTracking()
            .Include(category => category.Translations).ToListAsync();

        Assert.Equal(33, products.Count);
        Assert.Equal(5, categories.Count);
        Assert.Contains(products, product => product.IsQuoteOnly);
        Assert.Contains(products, product => !product.IsQuoteOnly);
        Assert.All(categories, category => Assert.Equal(2, category.Translations.Count));
        Assert.All(
            products.SelectMany(product => product.Translations).Select(text => text.Slug)
                .Concat(categories.SelectMany(category => category.Translations).Select(text => text.Slug)),
            slug => Assert.Matches(Slug(), slug));
        Assert.All(products, product =>
        {
            Assert.Equal(2, product.Translations.Count);
            Assert.NotEmpty(product.Specs);
            if (product.IsQuoteOnly)
            {
                Assert.Empty(product.Prices);
                Assert.Empty(product.Discounts);
            }
            else
            {
                Assert.Equal(0, product.Prices.Single(price => price.CurrencyCode == CurrencyCode.Vnd).Price % 1000);
                Assert.True(product.Prices.Single(price => price.CurrencyCode == CurrencyCode.Usd).Price > 0);
            }
        });
        Assert.Equal(3, products.Sum(product => product.Discounts.Count));
    }

    [Fact]
    public async Task EverySampleImageExistsInTheFrontendAsync()
    {
        await using var context = database.CreateContext();
        var publicFolder = Path.Combine(FindRepositoryPath(), "frontend", "public");

        var urls = await context.ProductImages.Select(image => image.Url).ToListAsync();

        Assert.Equal(136, urls.Count);
        Assert.All(urls, url => Assert.True(File.Exists(Path.Combine(publicFolder, url.TrimStart('/'))), url));
    }

    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$", RegexOptions.ExplicitCapture)]
    private static partial Regex Slug();

    private static string FindRepositoryPath()
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            if (File.Exists(Path.Combine(folder.FullName, "global.json")))
            {
                return folder.FullName;
            }
        }

        throw new InvalidOperationException("global.json was not found above the test output folder.");
    }
}
