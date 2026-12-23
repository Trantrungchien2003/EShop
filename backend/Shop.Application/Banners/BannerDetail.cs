using Shop.Domain.Banners;

namespace Shop.Application.Banners;

public sealed record BannerDetail(
    int Id,
    BannerText Vi,
    BannerText En,
    DateTimeOffset StartAt,
    DateTimeOffset EndAt,
    int SortOrder,
    bool IsActive,
    string? ImageUrl,
    string? MobileImageUrl,
    BannerStatus Status,
    byte[] Version);
