using Shop.Domain.DiscountCodes;

namespace Shop.Application.DiscountCodes;

public sealed record SaveDiscountCodeRequest(
    string? Code,
    DiscountCodeKind? Kind,
    int? Percent,
    decimal? AmountVnd,
    decimal? AmountUsd,
    decimal? MinOrderVnd,
    decimal? MinOrderUsd,
    DateTimeOffset? StartAt,
    DateTimeOffset? EndAt,
    int? MaxUses,
    bool IsActive,
    string? Note,
    byte[]? Version);
