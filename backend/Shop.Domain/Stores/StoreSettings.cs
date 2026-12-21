namespace Shop.Domain.Stores;

/// <summary>Single-row store contact and bank transfer settings. Id is always 1.</summary>
public class StoreSettings
{
    public const int RowId = 1;

    public int Id { get; init; } = RowId;

    public string? StoreName { get; set; }

    public string? AddressVi { get; set; }

    public string? AddressEn { get; set; }

    public string? Phone { get; set; }

    public string? ZaloPhone { get; set; }

    public string? WhatsAppPhone { get; set; }

    public string? Email { get; set; }

    public string? TaxCode { get; set; }

    public string? NotificationEmail { get; set; }

    public string? BankBin { get; set; }

    public string? BankName { get; set; }

    public string? BankAccountNumber { get; set; }

    public string? BankAccountName { get; set; }

    public bool HasBankAccount =>
        !string.IsNullOrWhiteSpace(BankBin)
        && !string.IsNullOrWhiteSpace(BankName)
        && !string.IsNullOrWhiteSpace(BankAccountNumber)
        && !string.IsNullOrWhiteSpace(BankAccountName);
}
