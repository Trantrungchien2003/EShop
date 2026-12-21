using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Application.Files;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Configurations;

public class DownloadConfiguration : IEntityTypeConfiguration<Download>
{
    public void Configure(EntityTypeBuilder<Download> builder)
    {
        builder.Property(download => download.Title).HasMaxLength(200);
        builder.Property(download => download.FileName).HasMaxLength(FileRules.MaxFileNameLength);
        builder.Property(download => download.Url).HasMaxLength(500);
        builder.HasIndex(download => download.Url);
    }
}
