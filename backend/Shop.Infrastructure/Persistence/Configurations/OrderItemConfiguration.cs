using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Orders;

namespace Shop.Infrastructure.Persistence.Configurations;

public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> builder)
    {
        builder.ToTable(table =>
        {
            table.HasCheckConstraint("CK_OrderItems_Quantity", "[Quantity] > 0");
            table.HasCheckConstraint("CK_OrderItems_DiscountPercent", "[DiscountPercent] BETWEEN 0 AND 99");
            table.HasCheckConstraint("CK_OrderItems_Prices", "[OriginalUnitPrice] >= 0 AND [UnitPrice] >= 0");
        });
        builder.Property(item => item.Sku).HasMaxLength(50);
        builder.Property(item => item.ProductName).HasMaxLength(200);
        builder.HasOne(item => item.Product).WithMany()
            .HasForeignKey(item => item.ProductId).OnDelete(DeleteBehavior.Restrict);
    }
}
