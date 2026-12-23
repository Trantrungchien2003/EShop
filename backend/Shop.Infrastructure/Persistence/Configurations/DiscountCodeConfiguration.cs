using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.DiscountCodes;

namespace Shop.Infrastructure.Persistence.Configurations;

public class DiscountCodeConfiguration : IEntityTypeConfiguration<DiscountCode>
{
    public void Configure(EntityTypeBuilder<DiscountCode> builder)
    {
        builder.Property(x => x.Version).IsRowVersion();
        builder.Property(x => x.Code).HasMaxLength(30).IsUnicode(false);
        builder.HasIndex(x => x.Code).IsUnique();
        builder.Property(x => x.Note).HasMaxLength(500);
    }
}
