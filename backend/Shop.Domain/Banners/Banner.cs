namespace Shop.Domain.Banners;

public class Banner
{
    public int Id { get; private set; }
    public string? ImagePath { get; set; }
    public string? MobileImagePath { get; set; }
    public DateTimeOffset StartAt { get; set; }
    public DateTimeOffset EndAt { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; }
    public DateTimeOffset CreatedAt { get; init; }
    public byte[] Version { get; private set; } = [];
    public List<BannerTranslation> Translations { get; } = [];

    public BannerStatus StatusAt(DateTimeOffset now) =>
    !IsActive ? BannerStatus.Off : now < StartAt ? BannerStatus.Upcoming
        : now < EndAt ? BannerStatus.Running : BannerStatus.Ended;
}
