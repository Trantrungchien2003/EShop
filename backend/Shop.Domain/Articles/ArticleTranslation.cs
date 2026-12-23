using Shop.Domain.Common;

namespace Shop.Domain.Articles;

public class ArticleTranslation
{
    public int ArticleId { get; private set; }
    public Language Language { get; init; }
    public string Title { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Summary { get; set; } = "";
    public string Body { get; set; } = "";
}
