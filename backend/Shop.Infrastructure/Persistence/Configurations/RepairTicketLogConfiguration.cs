using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Repairs;

namespace Shop.Infrastructure.Persistence.Configurations;

public class RepairTicketLogConfiguration : IEntityTypeConfiguration<RepairTicketLog>
{
    public void Configure(EntityTypeBuilder<RepairTicketLog> builder) =>
        builder.Property(log => log.Note).HasMaxLength(RepairTicket.MaxNoteLength);
}
