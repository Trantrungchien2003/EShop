namespace Shop.Domain.Products;

/// <summary>
/// A percentage sale, active from <see cref="StartAt"/> until just before <see cref="EndAt"/>.
/// Only for fixed-price products, and sales of one product must not overlap.
/// </summary>
public class ProductDiscount
{
    public int Id { get; private set; }

    public int ProductId { get; private set; }

    public required int Percent { get; set; }

    public required DateTimeOffset StartAt { get; set; }

    public required DateTimeOffset EndAt { get; set; }

    public DiscountStatus StatusAt(DateTimeOffset time) =>
        time < StartAt ? DiscountStatus.Upcoming
        : time < EndAt ? DiscountStatus.Running
        : DiscountStatus.Ended;
}
