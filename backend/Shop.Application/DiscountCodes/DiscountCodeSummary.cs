using Shop.Domain.DiscountCodes;

namespace Shop.Application.DiscountCodes;

public record DiscountCodeSummary(
    int Id,
    string Code,
    DiscountCodeKind Kind,
    int? Percent,
    decimal? AmountVnd,
    decimal? AmountUsd,
    decimal? MinOrderVnd,
    decimal? MinOrderUsd,
    DateTimeOffset StartAt,
    DateTimeOffset EndAt,
    int? MaxUses,
    bool IsActive,
    int UsedCount,
    string Status,
    DateTimeOffset CreatedAt)
{
    public static DiscountCodeSummary From(DiscountCode code, string status) =>
        new(code.Id, code.Code, code.Kind, code.Percent, code.AmountVnd, code.AmountUsd,
            code.MinOrderVnd, code.MinOrderUsd, code.StartAt, code.EndAt, code.MaxUses, code.IsActive,
            code.UsedCount, status, code.CreatedAt);
}
