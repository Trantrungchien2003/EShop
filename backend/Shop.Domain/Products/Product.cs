using Shop.Domain.Brands;
using Shop.Domain.Categories;

namespace Shop.Domain.Products;

public class Product
{
    public int Id { get; private set; }

    /// <summary>Changes on every update, so that saving an outdated copy can be refused.</summary>
    public byte[] Version { get; private set; } = [];

    public required string Sku { get; set; }

    public int CategoryId { get; set; }

    public Category? Category { get; set; }

    public int BrandId { get; set; }

    public Brand? Brand { get; set; }

    public int Stock { get; set; }

    /// <summary>
    /// Language-neutral values by key, for example <c>connectivity: [USB, LAN]</c>. The keys are in <see cref="SpecKeys"/>.
    /// </summary>
    public Dictionary<string, string[]> Specs { get; set; } = [];

    public int WarrantyMonths { get; set; }

    /// <summary>
    /// The price changes daily: show no price and accept quote requests instead of orders.
    /// </summary>
    public bool IsQuoteOnly { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>11-character YouTube video ID, or null when the product has no video.</summary>
    public string? YouTubeVideoId { get; set; }

    public ICollection<ProductTranslation> Translations { get; } = [];

    public ICollection<ProductPrice> Prices { get; } = [];

    public ICollection<ProductDiscount> Discounts { get; } = [];

    public ICollection<ProductImage> Images { get; } = [];

    public ICollection<Download> Downloads { get; } = [];

    public ICollection<ProductAccessory> Accessories { get; } = [];

    public void DeductStock(int quantity)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
        if (Stock < quantity)
        {
            throw new InvalidOperationException("Not enough stock.");
        }

        Stock -= quantity;
    }

    public void RestoreStock(int quantity)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
        Stock += quantity;
    }
}
