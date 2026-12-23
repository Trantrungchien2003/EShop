using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Infrastructure.Persistence.Configurations;

public class SerialConfiguration : IEntityTypeConfiguration<Serial>
{
    public void Configure(EntityTypeBuilder<Serial> builder)
    {
        builder.Property(serial => serial.Version).IsRowVersion();
        builder.Property(serial => serial.SerialNumber).HasMaxLength(Serial.MaxLength);
        builder.HasIndex(serial => serial.SerialNumber).IsUnique();
        builder.HasIndex(serial => new { serial.ProductId, serial.Status });

        builder.HasOne<Product>().WithMany()
            .HasForeignKey(serial => serial.ProductId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(serial => serial.ReceiptMovement).WithMany()
            .HasForeignKey(serial => serial.ReceiptMovementId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(serial => serial.RemovalMovement).WithMany()
            .HasForeignKey(serial => serial.RemovalMovementId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<OrderItem>().WithMany(item => item.Serials)
            .HasForeignKey(serial => serial.OrderItemId).OnDelete(DeleteBehavior.Restrict);
    }
}
