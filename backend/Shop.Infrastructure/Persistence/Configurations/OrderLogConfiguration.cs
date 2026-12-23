using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Orders;

namespace Shop.Infrastructure.Persistence.Configurations;

public class OrderLogConfiguration : IEntityTypeConfiguration<OrderLog>
{
    public void Configure(EntityTypeBuilder<OrderLog> builder)
    {
        // A serial assignment logs the entire order line in one entry. Staff notes still use Order.MaxNoteLength.
        builder.Property(log => log.Note).HasColumnType("nvarchar(max)");
    }
}
