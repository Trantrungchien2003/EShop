using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductResellerPriceConfiguration : IEntityTypeConfiguration<ProductResellerPrice>
{
    public void Configure(EntityTypeBuilder<ProductResellerPrice> builder)
    {
        builder.ToTable(table => table.HasCheckConstraint("CK_ProductResellerPrices_Price", "[Price] > 0 AND [Level] BETWEEN 1 AND 3"));
        builder.HasKey(price => new { price.ProductId, price.Level, price.CurrencyCode });
    }
}
