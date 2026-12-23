using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Domain.Questions;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ProductQuestionConfiguration : IEntityTypeConfiguration<ProductQuestion>
{
    public void Configure(EntityTypeBuilder<ProductQuestion> builder)
    {
        builder.ToTable("ProductQuestions");
        builder.HasIndex(r => r.RequestId).IsUnique();
        builder.HasIndex(r => new { r.ProductId, r.Status, r.AnsweredAt });
        builder.Property(r => r.AskerName).HasMaxLength(100);
        builder.Property(r => r.DisplayName).HasMaxLength(CustomerName.MaxNameLength);
        builder.Property(r => r.Email).HasMaxLength(EmailAddressRules.MaxLength);
        builder.Property(r => r.Question).HasMaxLength(1000);
        builder.Property(r => r.AnswerText).HasColumnName("Answer").HasMaxLength(2000);
        builder.Property(r => r.Version).IsRowVersion();
        builder.HasOne<Product>().WithMany().HasForeignKey(r => r.ProductId).OnDelete(DeleteBehavior.Restrict);
    }
}
