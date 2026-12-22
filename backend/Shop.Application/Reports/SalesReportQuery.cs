namespace Shop.Application.Reports;

/// <summary>The days of a sales report, in Vietnam time and both included. Empty means the last 30 days.</summary>
public sealed record SalesReportQuery
{
    public DateOnly? From { get; init; }

    public DateOnly? To { get; init; }
}
