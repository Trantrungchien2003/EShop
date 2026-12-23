using Microsoft.EntityFrameworkCore;

namespace Shop.Tests.Infrastructure.Persistence;

public class WarrantyMigrationTests
{
    [Fact]
    public async Task ExistingOrderItemsTakeTheirProductsCurrentWarrantyMonthsAsync()
    {
        var database = new DatabaseFixture();
        try
        {
            await using var context = database.CreateContext();
            await context.Database.MigrateAsync("20261223053928_AddSerials");
            await context.Database.ExecuteSqlRawAsync("""
                INSERT INTO Brands (Name, Slug, IsActive) VALUES ('Test', 'test', 1);
                DECLARE @brand int = SCOPE_IDENTITY();
                INSERT INTO Categories (SortOrder, IsActive) VALUES (1, 1);
                DECLARE @category int = SCOPE_IDENTITY();
                INSERT INTO Products (BrandId, CategoryId, Sku, Stock, WarrantyMonths, IsQuoteOnly, IsActive, Specs, TracksSerials)
                VALUES (@brand, @category, 'A', 0, 18, 0, 0, JSON_OBJECT(), 0),
                       (@brand, @category, 'B', 0, 0, 0, 1, JSON_OBJECT(), 0);
                INSERT INTO Orders (RequestId, Code, Language, CustomerName, Phone, CountryCode, Province, Address,
                    CurrencyCode, Total, PaidAmount, Status, PaymentMethod, PaymentStatus, ConsentAt, CreatedAt)
                VALUES (NEWID(), 'TEST', 'vi', 'Customer', '0912345678', 'VN', 'Hanoi', 'Test',
                    'VND', 20000, 0, 'New', 'CashOnDelivery', 'Unpaid', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET());
                DECLARE @orderId int = SCOPE_IDENTITY();
                INSERT INTO OrderItems (OrderId, ProductId, Sku, ProductName, Quantity, OriginalUnitPrice, DiscountPercent, UnitPrice)
                SELECT @orderId, Id, Sku, Sku, 1, 10000, 0, 10000 FROM Products;
                """);

            await context.Database.MigrateAsync();

            var months = await context.OrderItems.OrderBy(item => item.Sku).Select(item => item.WarrantyMonths).ToListAsync();
            Assert.Equal([18, 0], months);
        }
        finally
        {
            await database.DisposeAsync();
        }
    }
}
