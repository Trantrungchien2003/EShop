using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductPriceTierConfiguration : IEntityTypeConfiguration<ProductPriceTier>
{
    public void Configure(EntityTypeBuilder<ProductPriceTier> builder)
    {
        builder.ToTable(table => table.HasCheckConstraint("CK_ProductPriceTiers_Price", "[Price] > 0"));
        builder.HasKey(price => new { price.ProductId, price.CurrencyCode, price.MinQuantity });
    }
}
