namespace Shop.Application.DiscountCodes;

public sealed record DiscountCodeDetail : DiscountCodeSummary
{
    public DiscountCodeDetail(DiscountCodeSummary summary, string? note, byte[] version) : base(summary)
    {
        Note = note;
        Version = version;
    }

    public string? Note { get; }
    public byte[] Version { get; }
}
