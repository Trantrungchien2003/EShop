using Shop.Application.Common;

namespace Shop.Application.Reports;

/// <summary>Sales reports for administrators, by the Vietnam date orders and leads were created.</summary>
public class ReportService(IReportRepository repository, TimeProvider timeProvider)
{
    public const int DefaultDays = 30;

    public const int MaxDays = 366;

    public async Task<SalesReportDto> GetSalesAsync(SalesReportQuery query, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(query);

        var today = VietnamTime.Today(timeProvider);
        var to = query.To ?? (query.From is { } start ? Min(start.AddDays(DefaultDays - 1), today) : today);
        var from = query.From ?? to.AddDays(-(DefaultDays - 1));

        Dictionary<string, string[]> errors = [];
        if (from > to)
        {
            errors["from"] = ["The first day must not be after the last day."];
        }
        else if (to.DayNumber - from.DayNumber + 1 > MaxDays)
        {
            errors["to"] = [$"A report covers at most {MaxDays} days."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var startAt = VietnamTime.StartOf(from);
        var endAt = VietnamTime.StartOf(to.AddDays(1));
        var orders = await repository.GetOrdersAsync(startAt, endAt, cancellationToken);
        var items = await repository.GetItemsOfOrdersNotCancelledAsync(startAt, endAt, cancellationToken);
        var leads = await repository.GetLeadsAsync(startAt, endAt, cancellationToken);
        return SalesReportCalculator.Calculate(from, to, orders, items, leads);
    }

    private static DateOnly Min(DateOnly first, DateOnly second) => first < second ? first : second;
}
