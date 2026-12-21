using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Leads;

namespace Shop.Infrastructure.Persistence.Configurations;

public class LeadConfiguration : IEntityTypeConfiguration<Lead>
{
    public void Configure(EntityTypeBuilder<Lead> builder)
    {
        builder.Property(lead => lead.Name).HasMaxLength(100);
        builder.Property(lead => lead.Phone).HasMaxLength(20).IsUnicode(false);
        builder.Property(lead => lead.Message).HasMaxLength(2000);
        builder.HasIndex(lead => new { lead.Status, lead.CreatedAt });

        builder.HasOne(lead => lead.Product).WithMany()
            .HasForeignKey(lead => lead.ProductId).OnDelete(DeleteBehavior.Restrict);
    }
}
