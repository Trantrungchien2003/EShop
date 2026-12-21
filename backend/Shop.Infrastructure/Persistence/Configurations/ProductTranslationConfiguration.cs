using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductTranslationConfiguration : IEntityTypeConfiguration<ProductTranslation>
{
    public void Configure(EntityTypeBuilder<ProductTranslation> builder)
    {
        builder.HasKey(translation => new { translation.ProductId, translation.Language });
        builder.Property(translation => translation.Name).HasMaxLength(200);
        builder.Property(translation => translation.SearchName).HasMaxLength(200);
        builder.Property(translation => translation.Slug).HasMaxLength(220);
        builder.Property(translation => translation.Compatibility)
            .IsRequired()
            .HasMaxLength(5000)
            .HasDefaultValue(string.Empty);
        builder.HasIndex(translation => new { translation.Language, translation.Slug }).IsUnique();
    }
}
