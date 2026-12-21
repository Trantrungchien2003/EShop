namespace Shop.Domain.Products;

/// <summary>A driver or document that customers can download.</summary>
public class Download
{
    public int Id { get; private set; }

    public int ProductId { get; private set; }

    public required string Title { get; set; }

    public required string Url { get; set; }
}
