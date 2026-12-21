namespace Shop.Application.Stores;

/// <summary>Public store contact information shown to customers. Never includes bank account details.</summary>
public sealed record StoreContactDto(
    string? StoreName,
    StoreAddressDto Address,
    string? Phone,
    string? ZaloPhone,
    string? WhatsAppPhone,
    string? Email,
    string? TaxCode,
    bool AcceptsBankTransfer);
