namespace Shop.Application.Common;

/// <summary>Days as staff and customers in Vietnam see them. Vietnam has no daylight saving time.</summary>
public static class VietnamTime
{
    public static readonly TimeSpan Offset = TimeSpan.FromHours(7);

    public static DateOnly DateOf(DateTimeOffset value) => DateOnly.FromDateTime(value.ToOffset(Offset).DateTime);

    public static DateOnly Today(TimeProvider timeProvider) => DateOf(timeProvider.GetUtcNow());

    /// <summary>Midnight at the start of the day in Vietnam.</summary>
    public static DateTimeOffset StartOf(DateOnly date) => new(date.ToDateTime(TimeOnly.MinValue), Offset);
}
