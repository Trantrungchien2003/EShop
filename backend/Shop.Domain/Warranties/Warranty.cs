namespace Shop.Domain.Warranties;

public class Warranty
{
    private Warranty() { }

    public Warranty(int serialId, int orderItemId, DateOnly startDate, int months, DateTimeOffset createdAt)
    {
        SerialId = serialId;
        OrderItemId = orderItemId;
        StartDate = startDate;
        EndDate = CalculateEndDate(startDate, months);
        CreatedAt = createdAt;
    }

    public int Id { get; private set; }
    public int SerialId { get; private init; }
    public int OrderItemId { get; private init; }
    public DateOnly StartDate { get; private init; }
    public DateOnly EndDate { get; private init; }
    public DateTimeOffset CreatedAt { get; private init; }

    public static DateOnly CalculateEndDate(DateOnly startDate, int months)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(months);
        return startDate.AddMonths(months).AddDays(-1);
    }

    public bool IsCovered(DateOnly today) => StartDate <= today && today <= EndDate;
}
