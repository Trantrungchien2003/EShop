using Shop.Domain.Warranties;

namespace Shop.Application.Warranties;

public sealed record WarrantyDto(DateOnly StartDate, DateOnly EndDate, bool IsCovered)
{
    public static WarrantyDto? From(Warranty? warranty, DateOnly today) => warranty is null
        ? null
        : new(warranty.StartDate, warranty.EndDate, warranty.IsCovered(today));
}
