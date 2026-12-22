namespace Shop.Application.Reports;

/// <summary>Reads what reports count, for orders and leads created from <c>startAt</c> up to, not including, <c>endAt</c>.</summary>
public interface IReportRepository
{
    Task<IReadOnlyList<ReportOrderRow>> GetOrdersAsync(
        DateTimeOffset startAt, DateTimeOffset endAt, CancellationToken cancellationToken);

    Task<IReadOnlyList<ReportItemRow>> GetItemsOfOrdersNotCancelledAsync(
        DateTimeOffset startAt, DateTimeOffset endAt, CancellationToken cancellationToken);

    Task<IReadOnlyList<ReportLeadRow>> GetLeadsAsync(
        DateTimeOffset startAt, DateTimeOffset endAt, CancellationToken cancellationToken);
}
