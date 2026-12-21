using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductPriceConfiguration : IEntityTypeConfiguration<ProductPrice>
{
    public void Configure(EntityTypeBuilder<ProductPrice> builder)
    {
        builder.ToTable(table => table.HasCheckConstraint("CK_ProductPrices_Price", "[Price] >= 0"));
        builder.HasKey(price => new { price.ProductId, price.CurrencyCode });
    }
}
