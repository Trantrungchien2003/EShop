using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Stores;

namespace Shop.Infrastructure.Persistence.Configurations;

public class StoreSettingsConfiguration : IEntityTypeConfiguration<StoreSettings>
{
    public void Configure(EntityTypeBuilder<StoreSettings> builder)
    {
        builder.ToTable(table =>
            table.HasCheckConstraint("CK_StoreSettings_SingleRow", "[Id] = 1"));
        builder.Property(settings => settings.Id).ValueGeneratedNever();
        builder.Property(settings => settings.StoreName).HasMaxLength(100);
        builder.Property(settings => settings.AddressVi).HasMaxLength(300);
        builder.Property(settings => settings.AddressEn).HasMaxLength(300);
        builder.Property(settings => settings.Phone).HasMaxLength(20).IsUnicode(false);
        builder.Property(settings => settings.ZaloPhone).HasMaxLength(20).IsUnicode(false);
        builder.Property(settings => settings.WhatsAppPhone).HasMaxLength(20).IsUnicode(false);
        builder.Property(settings => settings.Email).HasMaxLength(254);
        builder.Property(settings => settings.TaxCode).HasMaxLength(20).IsUnicode(false);
        builder.Property(settings => settings.NotificationEmail).HasMaxLength(254);
        builder.Property(settings => settings.BankBin).HasMaxLength(6).IsFixedLength().IsUnicode(false);
        builder.Property(settings => settings.BankName).HasMaxLength(100);
        builder.Property(settings => settings.BankAccountNumber).HasMaxLength(19).IsUnicode(false);
        builder.Property(settings => settings.BankAccountName).HasMaxLength(100);
    }
}
