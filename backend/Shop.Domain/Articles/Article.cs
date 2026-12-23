namespace Shop.Domain.Articles;

public class Article
{
    public const int MaxImages = 30;
    public int Id { get; private set; }
    public ArticleKind Kind { get; set; }
    public string? CoverImagePath { get; set; }
    public bool IsPublished { get; private set; }
    public DateTimeOffset? PublishedAt { get; private set; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; private set; }
    public byte[] Version { get; private set; } = [];
    public List<ArticleTranslation> Translations { get; } = [];
    public List<ArticleImage> Images { get; } = [];

    public void Edit(bool publish, DateTimeOffset now)
    {
        UpdatedAt = now > UpdatedAt ? now : UpdatedAt.AddTicks(1);
        IsPublished = publish;
        if (publish) PublishedAt ??= UpdatedAt;
    }
}
