namespace Shop.Application.Banners;

public sealed record PublicBanner(
    int Id,
    string Title,
    string? Subtitle,
    string? LinkPath,
    string ImageUrl,
    string? MobileImageUrl,
    DateTimeOffset EndAt);
