using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Categories;

namespace Shop.Infrastructure.Persistence.Configurations;

public class CategoryTranslationConfiguration : IEntityTypeConfiguration<CategoryTranslation>
{
    public void Configure(EntityTypeBuilder<CategoryTranslation> builder)
    {
        builder.HasKey(translation => new { translation.CategoryId, translation.Language });
        builder.Property(translation => translation.Name).HasMaxLength(100);
        builder.Property(translation => translation.Slug).HasMaxLength(120);
        builder.HasIndex(translation => new { translation.Language, translation.Slug }).IsUnique();
    }
}
