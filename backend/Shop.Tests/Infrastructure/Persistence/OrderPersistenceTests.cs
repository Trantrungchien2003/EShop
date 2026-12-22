using Microsoft.EntityFrameworkCore;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Infrastructure.Users;

namespace Shop.Tests.Infrastructure.Persistence;

public class OrderPersistenceTests(DatabaseFixture database) : IClassFixture<DatabaseFixture>
{
    private static readonly DateTimeOffset _now = new(2026, 12, 21, 9, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task OrderFromALeadIsSavedWithItemsAndHistoryAsync()
    {
        var product = CreateProduct();
        var staff = new User { UserName = "staff@example.com" };
        await SaveAsync(staff);
        var lead = CreateLead();
        lead.AssignedToId = staff.Id;
        lead.Product = product;
        var order = CreateOrder();
        order.Lead = lead;
        order.Items.Add(CreateItem(product));
        order.Logs.Add(new OrderLog { Status = OrderStatus.New, UserId = staff.Id, Note = "Đã chốt giá", CreatedAt = _now });
        await SaveAsync(order);

        await using var context = database.CreateContext();
        var saved = await context.Orders
            .Include(item => item.Lead).Include(item => item.Items).Include(item => item.Logs)
            .AsSplitQuery()
            .SingleAsync(item => item.Id == order.Id);

        Assert.Equal(lead.Id, saved.LeadId);
        Assert.Equal(product.Id, saved.Lead!.ProductId);
        Assert.Equal(_now, saved.Lead.ConsentAt);
        Assert.Equal(OrderStatus.New, saved.Status);
        Assert.Equal(PaymentStatus.Unpaid, saved.PaymentStatus);
        Assert.Equal(1_350_000m, Assert.Single(saved.Items).UnitPrice);
        Assert.Equal("Đã chốt giá", Assert.Single(saved.Logs).Note);
    }

    [Fact]
    public async Task StatusesAreStoredAsTextAsync()
    {
        var order = CreateOrder();
        await SaveAsync(order);

        await using var context = database.CreateContext();
        var stored = await context.Database.SqlQuery<string>(
            $"SELECT CONCAT(Status, '/', PaymentMethod, '/', PaymentStatus, '/', CurrencyCode) AS Value FROM Orders WHERE Id = {order.Id}")
            .SingleAsync();

        Assert.Equal("New/CashOnDelivery/Unpaid/VND", stored);
    }

    [Theory]
    [InlineData("VN", CurrencyCode.Vnd, true)]
    [InlineData("US", CurrencyCode.Usd, true)]
    [InlineData("VN", CurrencyCode.Usd, false)]
    [InlineData("US", CurrencyCode.Vnd, false)]
    public async Task CurrencyFollowsTheDeliveryCountryAsync(string country, CurrencyCode currency, bool isValid)
    {
        var order = CreateOrder();
        order.CountryCode = country;
        order.CurrencyCode = currency;

        await AssertSaveAsync(order, isValid, "CK_Orders_CurrencyCode");
    }

    [Fact]
    public async Task DuplicateOrderCodeIsRejectedAsync()
    {
        var first = CreateOrder();
        await SaveAsync(first);
        var second = CreateOrder();
        second.Code = first.Code;

        await AssertSaveAsync(second, false, "IX_Orders_Code");
    }

    [Fact]
    public async Task NegativeShippingFeeIsRejectedAsync()
    {
        var order = CreateOrder();
        order.ShippingFee = -1;

        await AssertSaveAsync(order, false, "CK_Orders_ShippingFee");
    }

    [Theory]
    [InlineData(1, 0, 0, true, "")]
    [InlineData(1, 99, 0, true, "")]
    [InlineData(0, 0, 1000, false, "CK_OrderItems_Quantity")]
    [InlineData(1, 100, 1000, false, "CK_OrderItems_DiscountPercent")]
    [InlineData(1, -1, 1000, false, "CK_OrderItems_DiscountPercent")]
    [InlineData(1, 0, -1, false, "CK_OrderItems_Prices")]
    public async Task OrderItemValuesAreCheckedAsync(
        int quantity, int percent, int unitPrice, bool isValid, string constraint)
    {
        var item = CreateItem(CreateProduct());
        item.Quantity = quantity;
        item.DiscountPercent = percent;
        item.UnitPrice = unitPrice;
        var order = CreateOrder();
        order.Items.Add(item);

        await AssertSaveAsync(order, isValid, constraint);
    }

    [Theory]
    [InlineData(1, 1, true, "")]
    [InlineData(99, 1, true, "")]
    [InlineData(0, 1, false, "CK_ProductDiscounts_Percent")]
    [InlineData(100, 1, false, "CK_ProductDiscounts_Percent")]
    [InlineData(10, 0, false, "CK_ProductDiscounts_EndAt")]
    [InlineData(10, -1, false, "CK_ProductDiscounts_EndAt")]
    public async Task DiscountValuesAreCheckedAsync(int percent, int days, bool isValid, string constraint)
    {
        var product = CreateProduct();
        product.Discounts.Add(
            new ProductDiscount { Percent = percent, StartAt = _now, EndAt = _now.AddDays(days) });

        await AssertSaveAsync(product, isValid, constraint);
    }

    [Fact]
    public async Task ProductOrLeadUsedByAnOrderCannotBeDeletedAsync()
    {
        var product = CreateProduct();
        var order = CreateOrder();
        order.Lead = CreateLead();
        order.Items.Add(CreateItem(product));
        await SaveAsync(order);

        await using var context = database.CreateContext();
        await Assert.ThrowsAnyAsync<Exception>(
            () => context.Products.Where(item => item.Id == product.Id).ExecuteDeleteAsync());
        await Assert.ThrowsAnyAsync<Exception>(
            () => context.Leads.Where(item => item.Id == order.LeadId).ExecuteDeleteAsync());
    }

    private static Product CreateProduct()
    {
        var key = Guid.NewGuid().ToString("N");
        return new Product
        {
            Sku = key,
            Brand = new Brand { Name = "OCOM", Slug = $"ocom-{key}" },
            Category = new Category(),
        };
    }

    private static Lead CreateLead() => new()
    {
        RequestId = Guid.NewGuid(),
        Language = Language.Vi,
        CountryCode = "VN",
        Name = "Nguyễn Văn A",
        Phone = "0900000000",
        Source = LeadSource.QuoteForm,
        ConsentAt = _now,
        CreatedAt = _now,
    };

    private static Order CreateOrder() => new()
    {
        RequestId = Guid.NewGuid(),
        Language = Language.Vi,
        Province = "TP. Hồ Chí Minh",
        ConsentAt = _now,
        Code = Guid.NewGuid().ToString("N")[..20],
        CustomerName = "Nguyễn Văn A",
        Phone = "0900000000",
        Address = "1 Lê Lợi, TP. Hồ Chí Minh",
        CountryCode = "VN",
        CurrencyCode = CurrencyCode.Vnd,
        PaymentMethod = PaymentMethod.CashOnDelivery,
        CreatedAt = _now,
    };

    private static OrderItem CreateItem(Product product) => new()
    {
        Product = product,
        Sku = "SKU",
        ProductName = "Máy in",
        Quantity = 2,
        OriginalUnitPrice = 1_500_000m,
        DiscountPercent = 10,
        UnitPrice = 1_350_000m,
    };

    private async Task AssertSaveAsync(object entity, bool isValid, string constraint)
    {
        var exception = await Record.ExceptionAsync(() => SaveAsync(entity));
        if (isValid)
        {
            Assert.Null(exception);
            return;
        }

        Assert.IsType<DbUpdateException>(exception);
        Assert.Contains(constraint, exception.InnerException!.Message, StringComparison.Ordinal);
    }

    private async Task SaveAsync(object entity)
    {
        await using var context = database.CreateContext();
        context.Add(entity);
        await context.SaveChangesAsync();
    }
}
