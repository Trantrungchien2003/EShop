using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Domain.Orders;

/// <summary>Keeps the prices and product details at the time of purchase, in the currency of the order.</summary>
public class OrderItem
{
    public int Id { get; private set; }

    public int OrderId { get; private set; }

    public ICollection<Serial> Serials { get; } = [];

    public int ProductId { get; set; }

    public Product? Product { get; set; }

    public required string Sku { get; set; }

    /// <summary>The product name when ordered, in the order's language.</summary>
    public required string ProductName { get; set; }

    public required int Quantity { get; set; }

    public int WarrantyMonths { get; init; }

    /// <summary>The price before the sale, or the agreed price for a quote-only product.</summary>
    public required decimal OriginalUnitPrice { get; set; }

    public int? TierMinQuantity { get; set; }

    public int? ResellerLevel { get; set; }

    /// <summary>Zero when the product was not on sale.</summary>
    public int DiscountPercent { get; set; }

    public required decimal UnitPrice { get; set; }

    public decimal CodeDiscount { get; init; }

    public decimal LineTotal => UnitPrice * Quantity - CodeDiscount;
}
