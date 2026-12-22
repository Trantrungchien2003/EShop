using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Wishlists;

namespace Shop.Infrastructure.Persistence.Configurations;

public class WishlistItemConfiguration : IEntityTypeConfiguration<WishlistItem>
{
    public void Configure(EntityTypeBuilder<WishlistItem> builder)
    {
        builder.HasIndex(item => new { item.UserId, item.ProductId }).IsUnique();
        builder.HasOne(item => item.Product).WithMany()
            .HasForeignKey(item => item.ProductId).OnDelete(DeleteBehavior.Cascade);
    }
}
