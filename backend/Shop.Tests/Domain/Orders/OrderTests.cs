using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Tests.Domain.Orders;

public class OrderTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 22, 8, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(OrderStatus.New, OrderStatus.Confirmed, true)]
    [InlineData(OrderStatus.New, OrderStatus.Cancelled, true)]
    [InlineData(OrderStatus.New, OrderStatus.New, false)]
    [InlineData(OrderStatus.New, OrderStatus.Shipping, false)]
    [InlineData(OrderStatus.New, OrderStatus.Completed, false)]
    [InlineData(OrderStatus.Confirmed, OrderStatus.Shipping, true)]
    [InlineData(OrderStatus.Confirmed, OrderStatus.Cancelled, true)]
    [InlineData(OrderStatus.Confirmed, OrderStatus.New, false)]
    [InlineData(OrderStatus.Confirmed, OrderStatus.Confirmed, false)]
    [InlineData(OrderStatus.Confirmed, OrderStatus.Completed, false)]
    [InlineData(OrderStatus.Shipping, OrderStatus.Completed, true)]
    [InlineData(OrderStatus.Shipping, OrderStatus.New, false)]
    [InlineData(OrderStatus.Shipping, OrderStatus.Confirmed, false)]
    [InlineData(OrderStatus.Shipping, OrderStatus.Shipping, false)]
    [InlineData(OrderStatus.Shipping, OrderStatus.Cancelled, false)]
    [InlineData(OrderStatus.Completed, OrderStatus.New, false)]
    [InlineData(OrderStatus.Completed, OrderStatus.Confirmed, false)]
    [InlineData(OrderStatus.Completed, OrderStatus.Shipping, false)]
    [InlineData(OrderStatus.Completed, OrderStatus.Completed, false)]
    [InlineData(OrderStatus.Completed, OrderStatus.Cancelled, false)]
    [InlineData(OrderStatus.Cancelled, OrderStatus.New, false)]
    [InlineData(OrderStatus.Cancelled, OrderStatus.Confirmed, false)]
    [InlineData(OrderStatus.Cancelled, OrderStatus.Shipping, false)]
    [InlineData(OrderStatus.Cancelled, OrderStatus.Completed, false)]
    [InlineData(OrderStatus.Cancelled, OrderStatus.Cancelled, false)]
    public void StatusTableAllowsOnlyValidTransitions(OrderStatus from, OrderStatus to, bool expected)
    {
        var order = CreateOrder();
        order.Status = from;

        Assert.Equal(expected, order.CanChangeTo(to));
        Assert.Equal(expected, Order.GetAllowedNextStatuses(from).Contains(to));
    }

    [Fact]
    public void ConfirmingSetsShippingFeeRecalculatesTotalAndWritesStatusLog()
    {
        var order = CreateOrder();

        order.ChangeStatus(OrderStatus.Confirmed, shippingFee: 35_000m, note: "  Đã gọi xác nhận  ", userId: 7, _now);

        Assert.Equal(OrderStatus.Confirmed, order.Status);
        Assert.Equal(35_000m, order.ShippingFee);
        Assert.Equal(1_035_000m, order.Total);
        Assert.Equal(1_035_000m, order.AmountDue);
        var log = Assert.Single(order.Logs);
        Assert.Equal(OrderLogKind.Status, log.Kind);
        Assert.Equal(OrderStatus.Confirmed, log.Status);
        Assert.Equal(7, log.UserId);
        Assert.Equal("Đã gọi xác nhận", log.Note);
        Assert.Equal(35_000m, log.Amount);
        Assert.Equal(_now, log.CreatedAt);
    }

    [Fact]
    public void ConfirmingRequiresValidShippingFeeAndCancellingRequiresNote()
    {
        var order = CreateOrder();

        Assert.Throws<ArgumentOutOfRangeException>(() =>
            order.ChangeStatus(OrderStatus.Confirmed, shippingFee: null, note: null, userId: 1, _now));
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            order.ChangeStatus(OrderStatus.Confirmed, shippingFee: -1m, note: null, userId: 1, _now));
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            order.ChangeStatus(OrderStatus.Confirmed, shippingFee: 100.5m, note: null, userId: 1, _now));
        Assert.Throws<ArgumentException>(() =>
            order.ChangeStatus(OrderStatus.Cancelled, shippingFee: null, note: "   ", userId: 1, _now));
        Assert.Throws<InvalidOperationException>(() =>
            order.ChangeStatus(OrderStatus.Completed, shippingFee: null, note: null, userId: 1, _now));
    }

    [Fact]
    public void ShippingFeeChangeAfterPaymentUpdatesTotalAmountDueAndPaymentStatus()
    {
        var order = CreateOrder();
        order.ChangeStatus(OrderStatus.Confirmed, shippingFee: 50_000m, note: null, userId: 1, _now);
        order.MarkPaid(userId: 1, _now.AddMinutes(5));

        Assert.Equal(1_050_000m, order.Total);
        Assert.Equal(1_050_000m, order.PaidAmount);
        Assert.Equal(0m, order.AmountDue);
        Assert.Equal(PaymentStatus.Paid, order.PaymentStatus);

        // Raising the shipping fee creates an unpaid balance.
        order.SetShippingFee(80_000m, userId: 2, _now.AddMinutes(10));
        Assert.Equal(1_080_000m, order.Total);
        Assert.Equal(1_050_000m, order.PaidAmount);
        Assert.Equal(30_000m, order.AmountDue);
        Assert.Equal(PaymentStatus.Unpaid, order.PaymentStatus);

        // Lowering it back to or below PaidAmount restores Paid status and zero balance.
        order.SetShippingFee(40_000m, userId: 2, _now.AddMinutes(15));
        Assert.Equal(1_040_000m, order.Total);
        Assert.Equal(1_050_000m, order.PaidAmount);
        Assert.Equal(0m, order.AmountDue);
        Assert.Equal(PaymentStatus.Paid, order.PaymentStatus);

        Assert.Contains(order.Logs, log => log.Kind == OrderLogKind.ShippingFee && log.Amount == 80_000m);
        Assert.Contains(order.Logs, log => log.Kind == OrderLogKind.ShippingFee && log.Amount == 40_000m);
    }

    [Fact]
    public void MarkPaidIsRefusedOnCancelledOrderWhileMarkUnpaidWorksInEveryStatus()
    {
        var order = CreateOrder();
        order.ChangeStatus(OrderStatus.Confirmed, shippingFee: 0m, note: null, userId: 1, _now);
        order.MarkPaid(userId: 1, _now.AddMinutes(1));
        order.ChangeStatus(OrderStatus.Cancelled, shippingFee: null, note: "Khách hủy", userId: 1, _now.AddMinutes(2));

        Assert.Throws<InvalidOperationException>(() => order.MarkPaid(userId: 1, _now.AddMinutes(3)));

        order.MarkUnpaid(userId: 1, _now.AddMinutes(4));
        Assert.Equal(0m, order.PaidAmount);
        Assert.Equal(PaymentStatus.Unpaid, order.PaymentStatus);
        Assert.Equal(OrderLogKind.Payment, order.Logs.Last().Kind);
        Assert.Equal(0m, order.Logs.Last().Amount);
    }

    [Fact]
    public void SetShippingFeeIsRefusedOutsideConfirmedStatusAndAddNoteRecordsNoteLog()
    {
        var order = CreateOrder();
        Assert.Throws<InvalidOperationException>(() => order.SetShippingFee(20_000m, userId: 1, _now));

        order.AddNote("  Khách hẹn giao chiều  ", userId: 5, _now);
        var log = Assert.Single(order.Logs);
        Assert.Equal(OrderLogKind.Note, log.Kind);
        Assert.Equal(OrderStatus.New, log.Status);
        Assert.Equal("Khách hẹn giao chiều", log.Note);
        Assert.Equal(5, log.UserId);
        Assert.Null(log.Amount);
    }

    private static Order CreateOrder()
    {
        var order = new Order
        {
            RequestId = Guid.NewGuid(),
            Code = OrderCode.Create(_now),
            Language = Language.Vi,
            CustomerName = "Nguyễn Văn A",
            Phone = "0912345678",
            CountryCode = CountryCode.Vietnam,
            Province = "Hà Nội",
            Address = "123 Phố Huế",
            CurrencyCode = CurrencyCode.Vnd,
            PaymentMethod = PaymentMethod.BankTransfer,
            ConsentAt = _now,
            CreatedAt = _now,
        };
        order.Items.Add(new OrderItem
        {
            ProductId = 1,
            Sku = "PRN-01",
            ProductName = "Máy in nhiệt",
            Quantity = 2,
            OriginalUnitPrice = 500_000m,
            DiscountPercent = 0,
            UnitPrice = 500_000m,
        });
        order.RecalculateTotal();
        return order;
    }
}
