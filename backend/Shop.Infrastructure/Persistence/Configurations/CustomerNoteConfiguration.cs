using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Application.Customers;
using Shop.Domain.Customers;

namespace Shop.Infrastructure.Persistence.Configurations;

public class CustomerNoteConfiguration : IEntityTypeConfiguration<CustomerNote>
{
    public void Configure(EntityTypeBuilder<CustomerNote> builder)
    {
        builder.ToTable("CustomerNotes", table =>
        {
            table.HasCheckConstraint("CK_CustomerNotes_Contact", "([Phone] IS NULL AND [Email] IS NOT NULL) OR ([Phone] IS NOT NULL AND [Email] IS NULL)");
            table.HasCheckConstraint("CK_CustomerNotes_Done", "[FollowUpDoneAt] IS NULL OR [FollowUpOn] IS NOT NULL");
            table.HasCheckConstraint("CK_CustomerNotes_Text", "LEN([Text]) > 0");
        });
        builder.Property(n => n.Phone).HasMaxLength(20).IsUnicode(false);
        builder.Property(n => n.Email).HasMaxLength(CustomerFields.MaxEmailLength);
        builder.Property(n => n.Text).HasMaxLength(2000);
        builder.Property(n => n.Version).IsRowVersion();
        builder.HasIndex(n => n.Phone);
        builder.HasIndex(n => n.Email);
        builder.HasIndex(n => new { n.FollowUpOn, n.FollowUpDoneAt });
    }
}
