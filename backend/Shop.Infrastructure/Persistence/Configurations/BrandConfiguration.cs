using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Brands;

namespace Shop.Infrastructure.Persistence.Configurations;

public class BrandConfiguration : IEntityTypeConfiguration<Brand>
{
    public void Configure(EntityTypeBuilder<Brand> builder)
    {
        builder.Property(brand => brand.Name).HasMaxLength(100);
        builder.Property(brand => brand.Slug).HasMaxLength(120);
        builder.Property(brand => brand.LogoPath).HasMaxLength(300);
        builder.HasIndex(brand => brand.Slug).IsUnique();
    }
}
