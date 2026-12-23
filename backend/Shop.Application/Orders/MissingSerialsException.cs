namespace Shop.Application.Orders;

public sealed class MissingSerialsException(IReadOnlyList<MissingSerialsItemDto> items)
    : Exception("Assign all required serial numbers before shipping.")
{
    public IReadOnlyList<MissingSerialsItemDto> Items { get; } = items;
}
