using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Chats;
using Shop.Domain.Repairs;
using Shop.Domain.Stock;

namespace Shop.Infrastructure.Persistence.Configurations;

public class RepairTicketConfiguration : IEntityTypeConfiguration<RepairTicket>
{
    public void Configure(EntityTypeBuilder<RepairTicket> builder)
    {
        builder.Property(ticket => ticket.Version).IsRowVersion();
        builder.Property(ticket => ticket.Code).HasMaxLength(13).IsUnicode(false);
        builder.HasIndex(ticket => ticket.Code).IsUnique();
        builder.HasIndex(ticket => ticket.RequestId).IsUnique();
        builder.HasIndex(ticket => new { ticket.Status, ticket.CreatedAt });
        builder.Property(ticket => ticket.SerialNumber).HasMaxLength(Serial.MaxLength).IsUnicode(false);
        builder.Property(ticket => ticket.ProductText).HasMaxLength(200);
        builder.Property(ticket => ticket.Problem).HasMaxLength(2000);
        builder.Property(ticket => ticket.CustomerName).HasMaxLength(100);
        builder.Property(ticket => ticket.Phone).HasMaxLength(20).IsUnicode(false);
        builder.Property(ticket => ticket.Email).HasMaxLength(254);
        builder.Property(ticket => ticket.StaffNote).HasMaxLength(RepairTicket.MaxNoteLength);

        builder.HasOne(ticket => ticket.Serial).WithMany()
            .HasForeignKey(ticket => ticket.SerialId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(ticket => ticket.Product).WithMany()
            .HasForeignKey(ticket => ticket.ProductId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ChatSession>().WithMany()
            .HasForeignKey(ticket => ticket.ChatSessionId).OnDelete(DeleteBehavior.SetNull);
        builder.HasMany(ticket => ticket.Logs).WithOne()
            .HasForeignKey(log => log.TicketId).OnDelete(DeleteBehavior.Cascade);
    }
}
