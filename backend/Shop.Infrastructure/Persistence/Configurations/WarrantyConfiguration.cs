using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Orders;
using Shop.Domain.Stock;
using Shop.Domain.Warranties;

namespace Shop.Infrastructure.Persistence.Configurations;

public class WarrantyConfiguration : IEntityTypeConfiguration<Warranty>
{
    public void Configure(EntityTypeBuilder<Warranty> builder)
    {
        builder.HasOne<Serial>().WithOne(serial => serial.Warranty)
            .HasForeignKey<Warranty>(warranty => warranty.SerialId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<OrderItem>().WithMany()
            .HasForeignKey(warranty => warranty.OrderItemId).OnDelete(DeleteBehavior.Restrict);
    }
}
