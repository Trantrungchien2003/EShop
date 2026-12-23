using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Articles;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ArticleConfiguration : IEntityTypeConfiguration<Article>
{
    public void Configure(EntityTypeBuilder<Article> builder)
    {
        builder.Property(x => x.Kind).IsUnicode();
        builder.Property(x => x.CoverImagePath).HasMaxLength(300);
        builder.Property(x => x.Version).IsRowVersion();
        builder.HasMany(x => x.Translations).WithOne().HasForeignKey(x => x.ArticleId);
        builder.HasMany(x => x.Images).WithOne().HasForeignKey(x => x.ArticleId);
    }
}
