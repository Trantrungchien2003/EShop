using Microsoft.EntityFrameworkCore;
using Shop.Domain.Stock;

namespace Shop.Tests.Infrastructure.Persistence;

public class StockMigrationTests
{
    [Fact]
    public async Task OnlyProductsWithStockGetAnOpeningMovementAsync()
    {
        var database = new DatabaseFixture();
        try
        {
            await using var context = database.CreateContext();
            await context.Database.MigrateAsync("20261222144224_LinkLeadsToChatSessions");
            await context.Database.ExecuteSqlRawAsync("""
                INSERT INTO Brands (Name, Slug, IsActive) VALUES ('Test', 'test', 1);
                DECLARE @brand int = SCOPE_IDENTITY();
                INSERT INTO Categories (SortOrder, IsActive) VALUES (1, 1);
                DECLARE @category int = SCOPE_IDENTITY();
                INSERT INTO Products (BrandId, CategoryId, Sku, Stock, WarrantyMonths, IsQuoteOnly, IsActive, Specs)
                VALUES (@brand, @category, 'A', 7, 0, 0, 1, JSON_OBJECT()),
                       (@brand, @category, 'B', 0, 0, 0, 1, JSON_OBJECT()),
                       (@brand, @category, 'C', 2, 0, 0, 0, JSON_OBJECT());
                """);

            await context.Database.MigrateAsync();

            var products = await context.Products.Include(product => product.StockMovements).ToListAsync();
            Assert.Equal(3, products.Count);
            Assert.Equal(2, await context.StockMovements.CountAsync());
            Assert.All(products, product =>
            {
                Assert.False(product.TracksSerials);
                Assert.Null(product.LowStockLevel);
                Assert.Equal(product.Stock, product.StockMovements.Sum(item => item.Quantity));
                if (product.Stock > 0)
                {
                    var opening = Assert.Single(product.StockMovements);
                    Assert.Equal(StockMovementKind.Opening, opening.Kind);
                    Assert.Equal(product.Stock, opening.StockAfter);
                    Assert.Null(opening.UserId);
                    Assert.Null(opening.OrderId);
                }
            });
        }
        finally
        {
            await database.DisposeAsync();
        }
    }
}
