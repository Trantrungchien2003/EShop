using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence.Converters;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable(table =>
        {
            table.HasCheckConstraint("CK_Products_Stock", "[Stock] >= 0");
            table.HasCheckConstraint("CK_Products_WarrantyMonths", "[WarrantyMonths] >= 0");
        });
        builder.Property(product => product.Version).IsRowVersion();
        builder.Property(product => product.Sku).HasMaxLength(50);
        builder.HasIndex(product => product.Sku).IsUnique();
        builder.Property(product => product.YouTubeVideoId).HasMaxLength(11).IsUnicode(false);
        builder.Property(product => product.Specs)
            .HasColumnType("json")
            .HasConversion<SpecsConverter, SpecsComparer>();

        builder.HasOne(product => product.Category).WithMany()
            .HasForeignKey(product => product.CategoryId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(product => product.Brand).WithMany()
            .HasForeignKey(product => product.BrandId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(product => product.Translations).WithOne()
            .HasForeignKey(translation => translation.ProductId);
        builder.HasMany(product => product.Prices).WithOne()
            .HasForeignKey(price => price.ProductId);
        builder.HasMany(product => product.PriceTiers).WithOne()
            .HasForeignKey(tier => tier.ProductId);
        builder.HasMany(product => product.ResellerPrices).WithOne()
            .HasForeignKey(tier => tier.ProductId);
        builder.HasMany(product => product.Discounts).WithOne()
            .HasForeignKey(discount => discount.ProductId);
        builder.HasMany(product => product.Images).WithOne()
            .HasForeignKey(image => image.ProductId);
        builder.HasMany(product => product.Downloads).WithOne()
            .HasForeignKey(download => download.ProductId);
    }
}
