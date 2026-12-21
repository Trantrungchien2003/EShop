using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Orders;

namespace Shop.Infrastructure.Persistence.Configurations;

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> builder)
    {
        builder.ToTable(table =>
        {
            table.HasCheckConstraint("CK_Orders_Total", "[Total] >= 0");
            table.HasCheckConstraint(
                "CK_Orders_CurrencyCode",
                "([CountryCode] = 'VN' AND [CurrencyCode] = 'VND') OR ([CountryCode] <> 'VN' AND [CurrencyCode] = 'USD')");
        });
        builder.Property(order => order.Code).HasMaxLength(20).IsUnicode(false);
        builder.HasIndex(order => order.Code).IsUnique();
        builder.Property(order => order.CustomerName).HasMaxLength(100);
        builder.Property(order => order.Phone).HasMaxLength(20).IsUnicode(false);
        builder.Property(order => order.Address).HasMaxLength(500);
        builder.Property(order => order.CountryCode).HasMaxLength(2).IsFixedLength().IsUnicode(false);
        builder.HasIndex(order => new { order.Status, order.CreatedAt });

        builder.HasOne(order => order.Lead).WithMany()
            .HasForeignKey(order => order.LeadId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(order => order.Items).WithOne()
            .HasForeignKey(item => item.OrderId);
        builder.HasMany(order => order.Logs).WithOne()
            .HasForeignKey(log => log.OrderId);
    }
}
