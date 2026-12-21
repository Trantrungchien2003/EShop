namespace Shop.Application.Stores;

/// <summary>Full store contact, notification and bank transfer settings managed by administrators.</summary>
public sealed record StoreSettingsDto(
    string? StoreName = null,
    string? AddressVi = null,
    string? AddressEn = null,
    string? Phone = null,
    string? ZaloPhone = null,
    string? WhatsAppPhone = null,
    string? Email = null,
    string? TaxCode = null,
    string? NotificationEmail = null,
    string? BankBin = null,
    string? BankName = null,
    string? BankAccountNumber = null,
    string? BankAccountName = null);
