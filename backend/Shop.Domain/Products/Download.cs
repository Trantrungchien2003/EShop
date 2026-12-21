namespace Shop.Domain.Products;

/// <summary>A driver or document that customers can download.</summary>
public class Download
{
    public int Id { get; private set; }

    public int ProductId { get; private set; }

    public required string Title { get; set; }

    /// <summary>The name the file gets on the customer's computer. It is stored under another name.</summary>
    public required string FileName { get; set; }

    public long SizeBytes { get; set; }

    public required string Url { get; set; }
}
