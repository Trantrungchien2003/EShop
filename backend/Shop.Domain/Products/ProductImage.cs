namespace Shop.Domain.Products;

public class ProductImage
{
    public int Id { get; private set; }

    public int ProductId { get; private set; }

    public required string Url { get; set; }

    public int SortOrder { get; set; }
}
