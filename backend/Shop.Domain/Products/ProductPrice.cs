using Shop.Domain.Common;

namespace Shop.Domain.Products;

public class ProductPrice
{
    public int ProductId { get; private set; }

    public required CurrencyCode CurrencyCode { get; init; }

    public required decimal Price { get; set; }
}
