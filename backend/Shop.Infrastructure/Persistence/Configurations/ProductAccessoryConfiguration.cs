using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductAccessoryConfiguration : IEntityTypeConfiguration<ProductAccessory>
{
    public void Configure(EntityTypeBuilder<ProductAccessory> builder)
    {
        builder.ToTable("ProductAccessories", table =>
            table.HasCheckConstraint("CK_ProductAccessories_NotSelf", "[ProductId] <> [AccessoryId]"));
        builder.HasKey(item => new { item.ProductId, item.AccessoryId });

        builder.HasOne<Product>()
            .WithMany(product => product.Accessories)
            .HasForeignKey(item => item.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        // SQL Server refuses two cascade paths to the same table.
        builder.HasOne(item => item.Accessory)
            .WithMany()
            .HasForeignKey(item => item.AccessoryId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
