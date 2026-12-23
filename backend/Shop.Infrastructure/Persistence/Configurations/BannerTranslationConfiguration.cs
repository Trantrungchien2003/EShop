using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Banners;

namespace Shop.Infrastructure.Persistence.Configurations;

public class BannerTranslationConfiguration : IEntityTypeConfiguration<BannerTranslation>
{
    public void Configure(EntityTypeBuilder<BannerTranslation> builder)
    {
        builder.HasKey(x => new { x.BannerId, x.Language });
        builder.Property(x => x.Title).HasMaxLength(60);
        builder.Property(x => x.Subtitle).HasMaxLength(80);
        builder.Property(x => x.LinkPath).HasMaxLength(300);
    }
}
