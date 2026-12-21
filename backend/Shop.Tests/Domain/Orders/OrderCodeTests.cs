using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Tests.Domain.Orders;

public class OrderCodeTests
{
    [Fact]
    public void CreateUsesVietnamDateAndAllowedAlphabet()
    {
        // 2026-12-31 18:00 UTC is already 2027-01-01 01:00 in Vietnam (UTC+7).
        var at = new DateTimeOffset(2026, 12, 31, 18, 0, 0, TimeSpan.Zero);

        var code = OrderCode.Create(at);

        Assert.Equal(13, code.Length);
        Assert.StartsWith("ES270101", code, StringComparison.Ordinal);
        Assert.All(
            code[8..],
            character => Assert.Contains(character.ToString(), OrderCode.Alphabet, StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("es261221ab2cd", "ES261221AB2CD")]
    [InlineData("  ES-261221 - ab2cd  ", "ES261221AB2CD")]
    [InlineData("es 26 12 21 - 23456", "ES26122123456")]
    [InlineData("   ", "")]
    public void NormalizeTrimsRemovesSpacesAndHyphensAndUpperCases(string input, string expected) =>
        Assert.Equal(expected, OrderCode.Normalize(input));

    [Fact]
    public void OrderRecalculateTotalAndAmountDueFollowDomainRules()
    {
        var now = DateTimeOffset.UtcNow;
        var order = new Order
        {
            RequestId = Guid.NewGuid(),
            Code = OrderCode.Create(now),
            Language = Language.Vi,
            CustomerName = "Khách hàng",
            Phone = "0912345678",
            CountryCode = "VN",
            Province = "Hà Nội",
            Address = "123 Phố Huế",
            CurrencyCode = CurrencyCode.Vnd,
            PaymentMethod = PaymentMethod.BankTransfer,
            ConsentAt = now,
            CreatedAt = now,
        };
        order.Items.Add(new OrderItem
        {
            ProductId = 1,
            Sku = "SKU-1",
            ProductName = "Máy in",
            Quantity = 2,
            OriginalUnitPrice = 1_000_000m,
            DiscountPercent = 10,
            UnitPrice = 900_000m,
        });

        order.RecalculateTotal();
        Assert.Equal(1_800_000m, order.ItemsTotal);
        Assert.Equal(1_800_000m, order.Total);
        Assert.Equal(1_800_000m, order.AmountDue);

        order.ShippingFee = 50_000m;
        order.RecalculateTotal();
        Assert.Equal(1_850_000m, order.Total);
        Assert.Equal(1_850_000m, order.AmountDue);

        order.PaidAmount = 500_000m;
        Assert.Equal(1_350_000m, order.AmountDue);

        order.PaidAmount = 2_000_000m;
        Assert.Equal(0m, order.AmountDue);

        order.PaidAmount = 0m;
        order.Status = OrderStatus.Cancelled;
        Assert.Equal(0m, order.AmountDue);
    }
}
