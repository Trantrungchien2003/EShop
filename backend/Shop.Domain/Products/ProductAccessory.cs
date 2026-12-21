namespace Shop.Domain.Products;

/// <summary>An accessory product linked to a product, in one direction only.</summary>
public class ProductAccessory
{
    public int ProductId { get; set; }

    public int AccessoryId { get; set; }

    public Product? Accessory { get; set; }

    public int SortOrder { get; set; }
}
