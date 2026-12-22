using Shop.Application.Reports;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;

namespace Shop.Tests.Application.Reports;

public class SalesReportCalculatorTests
{
    private static readonly DateOnly _from = new(2026, 12, 1);

    private static readonly DateOnly _to = new(2026, 12, 3);

    [Fact]
    public void KeepsEachCurrencyApart()
    {
        List<ReportOrderRow> orders =
        [
            Order(1, OrderStatus.Completed, CurrencyCode.Vnd, 1_030_000m, shipping: 30_000m, paid: 1_030_000m),
            Order(1, OrderStatus.Completed, CurrencyCode.Usd, 52m, shipping: 12m, paid: 52m),
            Order(2, OrderStatus.Confirmed, CurrencyCode.Vnd, 500_000m, shipping: 20_000m, paid: 100_000m),
            Order(2, OrderStatus.New, CurrencyCode.Usd, 40m),
            Order(3, OrderStatus.Cancelled, CurrencyCode.Vnd, 900_000m, paid: 900_000m),
        ];

        var report = SalesReportCalculator.Calculate(_from, _to, orders, [], []);

        var vnd = report.Sales.Single(sales => sales.Currency == CurrencyCode.Vnd);
        Assert.Equal(new CurrencySalesDto(CurrencyCode.Vnd, 1, 1_030_000m, 30_000m, 1, 500_000m, 1_130_000m), vnd);
        var usd = report.Sales.Single(sales => sales.Currency == CurrencyCode.Usd);
        Assert.Equal(new CurrencySalesDto(CurrencyCode.Usd, 1, 52m, 12m, 1, 40m, 52m), usd);
        Assert.Equal(new OrderStatusCountsDto(1, 1, 0, 2, 1), report.Orders);
        Assert.Equal(5, report.Orders.Total);
    }

    [Fact]
    public void ListsEveryDayByVietnamDate()
    {
        List<ReportOrderRow> orders =
        [
            // 23:30 UTC on 1 December is 06:30 on 2 December in Vietnam.
            new(new DateTimeOffset(2026, 12, 1, 23, 30, 0, TimeSpan.Zero), OrderStatus.Completed, CurrencyCode.Vnd, 200_000m, null, 0m),
            Order(2, OrderStatus.Completed, CurrencyCode.Usd, 30m),
            Order(2, OrderStatus.Cancelled, CurrencyCode.Vnd, 999_000m),
        ];

        var report = SalesReportCalculator.Calculate(_from, _to, orders, [], []);

        Assert.Equal(
            [
                new DailySalesDto(_from, 0, 0m, 0m),
                new DailySalesDto(_from.AddDays(1), 3, 200_000m, 30m),
                new DailySalesDto(_to, 0, 0m, 0m),
            ],
            report.Days);
    }

    [Fact]
    public void RanksBestSellersByQuantity()
    {
        List<ReportItemRow> items =
        [
            new(1, 10, "A", "Máy A", CurrencyCode.Vnd, 1, 100_000m),
            new(2, 10, "A", "Máy A", CurrencyCode.Usd, 2, 8m),
            new(2, 11, "B", "Máy B", CurrencyCode.Usd, 5, 50m),
            new(3, 12, "C", "Máy C", CurrencyCode.Vnd, 3, 300_000m),
        ];
        items.AddRange(Enumerable.Range(20, 12).Select(id => new ReportItemRow(4, id, $"Z{id}", "Khác", CurrencyCode.Vnd, 1, 1m)));

        var report = SalesReportCalculator.Calculate(_from, _to, [], items, []);

        Assert.Equal(SalesReportCalculator.BestSellerCount, report.BestSellers.Count);
        Assert.Equal(new BestSellerDto(11, "B", "Máy B", 5, 1, 0m, 50m), report.BestSellers[0]);
        Assert.Equal(new BestSellerDto(10, "A", "Máy A", 3, 2, 100_000m, 8m), report.BestSellers[1]);
        Assert.Equal(new BestSellerDto(12, "C", "Máy C", 3, 1, 300_000m, 0m), report.BestSellers[2]);
    }

    [Fact]
    public void CountsLeadsAndConversionsBySource()
    {
        List<ReportLeadRow> leads =
        [
            new(LeadSource.QuoteForm, IsConverted: true),
            new(LeadSource.QuoteForm, IsConverted: false),
            new(LeadSource.ConsultationForm, IsConverted: false),
        ];

        var report = SalesReportCalculator.Calculate(_from, _to, [], [], leads);

        Assert.Equal(3, report.Leads.Total);
        Assert.Equal(1, report.Leads.Converted);
        Assert.Equal(
            [
                new LeadSourceCountDto(LeadSource.QuoteForm, 2, 1),
                new LeadSourceCountDto(LeadSource.ConsultationForm, 1, 0),
                new LeadSourceCountDto(LeadSource.Chat, 0, 0),
            ],
            report.Leads.BySource);
    }

    private static ReportOrderRow Order(
        int day, OrderStatus status, CurrencyCode currency, decimal total, decimal? shipping = null, decimal paid = 0m) =>
        new(new DateTimeOffset(2026, 12, day, 10, 0, 0, TimeSpan.FromHours(7)), status, currency, total, shipping, paid);
}
