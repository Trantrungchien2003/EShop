namespace Shop.Application.Reports;

/// <summary>Orders placed in the period by their status today, in any currency.</summary>
public sealed record OrderStatusCountsDto(int New, int Confirmed, int Shipping, int Completed, int Cancelled)
{
    public int Total => New + Confirmed + Shipping + Completed + Cancelled;
}
