using Shop.Domain.Common;

namespace Shop.Domain.Products;

public class ProductResellerPrice
{
    public int ProductId { get; private set; }

    public required CurrencyCode CurrencyCode { get; init; }

    public required int Level { get; init; }

    public required decimal Price { get; set; }
}
