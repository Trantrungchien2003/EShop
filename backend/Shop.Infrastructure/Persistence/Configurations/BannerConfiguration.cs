using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Banners;

namespace Shop.Infrastructure.Persistence.Configurations;

public class BannerConfiguration : IEntityTypeConfiguration<Banner>
{
    public void Configure(EntityTypeBuilder<Banner> builder)
    {
        builder.Property(x => x.ImagePath).HasMaxLength(300);
        builder.Property(x => x.MobileImagePath).HasMaxLength(300);
        builder.Property(x => x.Version).IsRowVersion();
        builder.HasMany(x => x.Translations).WithOne().HasForeignKey(x => x.BannerId);
    }
}
