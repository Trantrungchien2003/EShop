using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Domain.Reviews;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductReviewConfiguration : IEntityTypeConfiguration<ProductReview>
{
    public void Configure(EntityTypeBuilder<ProductReview> builder)
    {
        builder.ToTable("ProductReviews", table => table.HasCheckConstraint("CK_ProductReviews_Rating", "[Rating] BETWEEN 1 AND 5"));
        builder.HasIndex(r => new { r.ProductId, r.UserId }).IsUnique();
        builder.HasIndex(r => new { r.ProductId, r.IsHidden, r.CreatedAt });
        builder.Property(r => r.Comment).HasMaxLength(ProductReview.MaxCommentLength);
        builder.Property(r => r.DisplayName).HasMaxLength(ProductReview.MaxNameLength);
        builder.Property(r => r.HiddenNote).HasMaxLength(ProductReview.MaxNoteLength);
        builder.Property(r => r.Version).IsRowVersion();
        builder.HasOne<Product>().WithMany().HasForeignKey(r => r.ProductId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Order>().WithMany().HasForeignKey(r => r.OrderId).OnDelete(DeleteBehavior.Restrict);
    }
}
