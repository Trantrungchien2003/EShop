namespace Shop.Application.Articles;

public class ArticleImageConflictException(string reason) : Exception(reason)
{
    public string Reason { get; } = reason;
}
