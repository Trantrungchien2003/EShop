namespace Shop.Domain.Articles;

public class ArticleImage
{
    public int Id { get; private set; }
    public int ArticleId { get; private set; }
    public required string Path { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
}
