using Shop.Domain.Banners;

namespace Shop.Application.Banners;

public sealed record BannerSummary(
    int Id,
    string ViTitle,
    string? ImageUrl,
    DateTimeOffset StartAt,
    DateTimeOffset EndAt,
    int SortOrder,
    bool IsActive,
    BannerStatus Status);
