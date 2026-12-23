using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Articles;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ArticleTranslationConfiguration : IEntityTypeConfiguration<ArticleTranslation>
{
    public void Configure(EntityTypeBuilder<ArticleTranslation> builder)
    {
        builder.HasKey(x => new { x.ArticleId, x.Language });
        builder.HasIndex(x => new { x.Language, x.Slug }).IsUnique();
        builder.Property(x => x.Title).HasMaxLength(150);
        builder.Property(x => x.Slug).HasMaxLength(150);
        builder.Property(x => x.Summary).HasMaxLength(300);
    }
}
