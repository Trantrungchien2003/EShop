namespace Shop.Application.Banners;

public sealed record BannerPage(IReadOnlyList<BannerSummary> Items, int TotalCount, int Page, int PageSize);
