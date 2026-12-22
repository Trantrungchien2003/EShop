using Shop.Application.Common;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;

namespace Shop.Application.Reports;

/// <summary>Adds up a sales report. Every sum stays within one currency.</summary>
public static class SalesReportCalculator
{
    public const int BestSellerCount = 10;

    public static SalesReportDto Calculate(
        DateOnly from,
        DateOnly to,
        IReadOnlyList<ReportOrderRow> orders,
        IReadOnlyList<ReportItemRow> items,
        IReadOnlyList<ReportLeadRow> leads)
    {
        ArgumentNullException.ThrowIfNull(orders);
        ArgumentNullException.ThrowIfNull(items);
        ArgumentNullException.ThrowIfNull(leads);

        var sales = Enum.GetValues<CurrencyCode>()
            .Select(currency => SalesIn(currency, orders.Where(order => order.Currency == currency).ToList()))
            .ToList();

        var counts = new OrderStatusCountsDto(
            orders.Count(order => order.Status == OrderStatus.New),
            orders.Count(order => order.Status == OrderStatus.Confirmed),
            orders.Count(order => order.Status == OrderStatus.Shipping),
            orders.Count(order => order.Status == OrderStatus.Completed),
            orders.Count(order => order.Status == OrderStatus.Cancelled));

        var bySource = Enum.GetValues<LeadSource>()
            .Select(source => new LeadSourceCountDto(
                source,
                leads.Count(lead => lead.Source == source),
                leads.Count(lead => lead.Source == source && lead.IsConverted)))
            .ToList();
        var leadReport = new LeadReportDto(leads.Count, leads.Count(lead => lead.IsConverted), bySource);

        return new(from, to, sales, counts, leadReport, Days(from, to, orders), BestSellers(items));
    }

    private static CurrencySalesDto SalesIn(CurrencyCode currency, List<ReportOrderRow> orders)
    {
        var completed = orders.Where(order => order.Status == OrderStatus.Completed).ToList();
        var open = orders
            .Where(order => order.Status is OrderStatus.New or OrderStatus.Confirmed or OrderStatus.Shipping)
            .ToList();

        return new(
            currency,
            completed.Count,
            completed.Sum(order => order.Total),
            completed.Sum(order => order.ShippingFee ?? 0m),
            open.Count,
            open.Sum(order => order.Total),
            orders.Where(order => order.Status != OrderStatus.Cancelled).Sum(order => order.PaidAmount));
    }

    private static List<DailySalesDto> Days(DateOnly from, DateOnly to, IReadOnlyList<ReportOrderRow> orders)
    {
        var byDay = orders.ToLookup(order => VietnamTime.DateOf(order.CreatedAt));
        List<DailySalesDto> days = [];
        for (var date = from; date <= to; date = date.AddDays(1))
        {
            var placed = byDay[date].ToList();
            var completed = placed.Where(order => order.Status == OrderStatus.Completed).ToList();
            days.Add(new(
                date,
                placed.Count,
                completed.Where(order => order.Currency == CurrencyCode.Vnd).Sum(order => order.Total),
                completed.Where(order => order.Currency == CurrencyCode.Usd).Sum(order => order.Total)));
        }

        return days;
    }

    private static List<BestSellerDto> BestSellers(IReadOnlyList<ReportItemRow> items) =>
        items
            .GroupBy(item => item.ProductId)
            .Select(group => new BestSellerDto(
                group.Key,
                group.First().Sku,
                group.First().Name,
                group.Sum(item => item.Quantity),
                group.Select(item => item.OrderId).Distinct().Count(),
                group.Where(item => item.Currency == CurrencyCode.Vnd).Sum(item => item.LineTotal),
                group.Where(item => item.Currency == CurrencyCode.Usd).Sum(item => item.LineTotal)))
            .OrderByDescending(seller => seller.Quantity)
            .ThenByDescending(seller => seller.Orders)
            .ThenBy(seller => seller.Sku, StringComparer.Ordinal)
            .Take(BestSellerCount)
            .ToList();
}
