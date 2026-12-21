using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductDiscountConfiguration : IEntityTypeConfiguration<ProductDiscount>
{
    public void Configure(EntityTypeBuilder<ProductDiscount> builder)
    {
        builder.ToTable(table =>
        {
            table.HasCheckConstraint("CK_ProductDiscounts_Percent", "[Percent] BETWEEN 1 AND 99");
            table.HasCheckConstraint("CK_ProductDiscounts_EndAt", "[EndAt] > [StartAt]");
        });
        builder.HasIndex(discount => new { discount.ProductId, discount.StartAt }).IsUnique();
    }
}
