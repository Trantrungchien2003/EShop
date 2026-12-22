namespace Shop.Application.Reports;

/// <summary>A sales report for the days from <c>From</c> to <c>To</c> in Vietnam time, by the date orders were placed.</summary>
public sealed record SalesReportDto(
    DateOnly From,
    DateOnly To,
    IReadOnlyList<CurrencySalesDto> Sales,
    OrderStatusCountsDto Orders,
    LeadReportDto Leads,
    IReadOnlyList<DailySalesDto> Days,
    IReadOnlyList<BestSellerDto> BestSellers);
