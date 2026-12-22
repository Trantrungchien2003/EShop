using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Payments;

namespace Shop.Infrastructure.Persistence.Configurations;

public class OnlinePaymentConfiguration : IEntityTypeConfiguration<OnlinePayment>
{
    public void Configure(EntityTypeBuilder<OnlinePayment> builder)
    {
        builder.ToTable(table => table.HasCheckConstraint("CK_OnlinePayments_Amount", "[Amount] > 0"));
        builder.Property(payment => payment.Version).IsRowVersion();
        builder.Property(payment => payment.Reference).HasMaxLength(OnlinePayment.MaxReferenceLength).IsUnicode(false);
        builder.HasIndex(payment => payment.Reference).IsUnique();
        builder.Property(payment => payment.ResponseCode).HasMaxLength(10).IsUnicode(false);
        builder.Property(payment => payment.TransactionNo).HasMaxLength(40).IsUnicode(false);
        builder.Property(payment => payment.BankCode).HasMaxLength(20).IsUnicode(false);
        builder.HasIndex(payment => new { payment.OrderId, payment.CreatedAt });
        builder.HasOne(payment => payment.Order).WithMany()
            .HasForeignKey(payment => payment.OrderId).OnDelete(DeleteBehavior.Restrict);
    }
}
