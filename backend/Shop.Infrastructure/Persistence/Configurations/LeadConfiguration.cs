using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Chats;
using Shop.Domain.Leads;

namespace Shop.Infrastructure.Persistence.Configurations;

public class LeadConfiguration : IEntityTypeConfiguration<Lead>
{
    public void Configure(EntityTypeBuilder<Lead> builder)
    {
        builder.ToTable(table =>
        {
            table.HasCheckConstraint("CK_Leads_Contact", "[Phone] IS NOT NULL OR [Email] IS NOT NULL");
            table.HasCheckConstraint("CK_Leads_Quantity", "[Quantity] IS NULL OR [Quantity] > 0");
        });
        builder.Property(lead => lead.Version).IsRowVersion();
        builder.HasIndex(lead => lead.RequestId).IsUnique();
        builder.Property(lead => lead.Name).HasMaxLength(100);
        builder.Property(lead => lead.Phone).HasMaxLength(20).IsUnicode(false);
        builder.Property(lead => lead.Email).HasMaxLength(254);
        builder.Property(lead => lead.CountryCode).HasMaxLength(2).IsFixedLength().IsUnicode(false);
        builder.Property(lead => lead.Message).HasMaxLength(2000);
        builder.Property(lead => lead.StaffNote).HasMaxLength(2000);
        builder.HasIndex(lead => new { lead.Status, lead.CreatedAt });

        builder.HasOne(lead => lead.Product).WithMany()
            .HasForeignKey(lead => lead.ProductId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ChatSession>().WithMany()
            .HasForeignKey(lead => lead.ChatSessionId).OnDelete(DeleteBehavior.SetNull);
    }
}
