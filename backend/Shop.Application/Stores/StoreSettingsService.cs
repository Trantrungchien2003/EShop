using System.Text.RegularExpressions;
using Shop.Application.Common;
using Shop.Domain.Common;

namespace Shop.Application.Stores;

/// <summary>Reads public store contact information and lets administrators update store settings.</summary>
public partial class StoreSettingsService(IStoreSettingsRepository repository)
{
    private const int MaxStoreNameLength = 100;

    private const int MaxAddressLength = 300;

    private const int MaxBankNameLength = 100;

    private const int MaxBankAccountNameLength = 100;

    public async Task<StoreContactDto> GetContactAsync(CancellationToken cancellationToken)
    {
        var settings = await repository.FindAsync(cancellationToken);
        return settings is null
            ? new StoreContactDto(null, new StoreAddressDto(null, null), null, null, null, null, null, false)
            : new StoreContactDto(
                settings.StoreName,
                new StoreAddressDto(settings.AddressVi, settings.AddressEn),
                settings.Phone,
                settings.ZaloPhone,
                settings.WhatsAppPhone,
                settings.Email,
                settings.TaxCode,
                settings.HasBankAccount);
    }

    public async Task<StoreSettingsDto> GetAsync(CancellationToken cancellationToken)
    {
        var settings = await repository.FindAsync(cancellationToken);
        return settings is null
            ? new StoreSettingsDto()
            : new StoreSettingsDto(
                settings.StoreName,
                settings.AddressVi,
                settings.AddressEn,
                settings.Phone,
                settings.ZaloPhone,
                settings.WhatsAppPhone,
                settings.Email,
                settings.TaxCode,
                settings.NotificationEmail,
                settings.BankBin,
                settings.BankName,
                settings.BankAccountNumber,
                settings.BankAccountName);
    }

    public async Task UpdateAsync(StoreSettingsDto request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        Dictionary<string, string[]> errors = [];

        var storeName = TrimToNull(request.StoreName);
        if (storeName is not null && storeName.Length > MaxStoreNameLength)
        {
            errors["storeName"] = [$"Store name must be at most {MaxStoreNameLength} characters."];
        }

        var addressVi = TrimToNull(request.AddressVi);
        if (addressVi is not null && addressVi.Length > MaxAddressLength)
        {
            errors["addressVi"] = [$"Vietnamese address must be at most {MaxAddressLength} characters."];
        }

        var addressEn = TrimToNull(request.AddressEn);
        if (addressEn is not null && addressEn.Length > MaxAddressLength)
        {
            errors["addressEn"] = [$"English address must be at most {MaxAddressLength} characters."];
        }

        var phone = ValidatePhone(request.Phone, "phone", errors);
        var zaloPhone = ValidatePhone(request.ZaloPhone, "zaloPhone", errors);
        var whatsAppPhone = ValidatePhone(request.WhatsAppPhone, "whatsAppPhone", errors);
        var email = ValidateEmail(request.Email, "email", errors);
        var notificationEmail = ValidateEmail(request.NotificationEmail, "notificationEmail", errors);

        var taxCode = TrimToNull(request.TaxCode);
        if (taxCode is not null && !TaxCodePattern().IsMatch(taxCode))
        {
            errors["taxCode"] = ["Tax code must be 10 digits, optionally followed by a hyphen and 3 digits."];
        }

        var bankBin = TrimToNull(request.BankBin);
        var bankName = TrimToNull(request.BankName);
        var bankAccountNumber = TrimToNull(request.BankAccountNumber);
        var bankAccountName = TrimToNull(request.BankAccountName);

        var anyBankFieldSet = bankBin is not null
            || bankName is not null
            || bankAccountNumber is not null
            || bankAccountName is not null;

        if (anyBankFieldSet)
        {
            if (bankBin is null)
            {
                errors["bankBin"] = ["Bank BIN is required when configuring a bank account."];
            }
            else if (!BankBinPattern().IsMatch(bankBin))
            {
                errors["bankBin"] = ["Bank BIN must be 6 digits."];
            }

            if (bankName is null)
            {
                errors["bankName"] = ["Bank name is required when configuring a bank account."];
            }
            else if (bankName.Length > MaxBankNameLength)
            {
                errors["bankName"] = [$"Bank name must be at most {MaxBankNameLength} characters."];
            }

            if (bankAccountNumber is null)
            {
                errors["bankAccountNumber"] = ["Bank account number is required when configuring a bank account."];
            }
            else if (!BankAccountNumberPattern().IsMatch(bankAccountNumber))
            {
                errors["bankAccountNumber"] = ["Bank account number must be 6 to 19 letters or digits."];
            }

            if (bankAccountName is null)
            {
                errors["bankAccountName"] = ["Bank account name is required when configuring a bank account."];
            }
            else if (bankAccountName.Length > MaxBankAccountNameLength)
            {
                errors["bankAccountName"] = [$"Bank account name must be at most {MaxBankAccountNameLength} characters."];
            }
            else
            {
                bankAccountName = bankAccountName.ToUpperInvariant();
            }
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var settings = await repository.GetOrCreateAsync(cancellationToken);
        settings.StoreName = storeName;
        settings.AddressVi = addressVi;
        settings.AddressEn = addressEn;
        settings.Phone = phone;
        settings.ZaloPhone = zaloPhone;
        settings.WhatsAppPhone = whatsAppPhone;
        settings.Email = email;
        settings.TaxCode = taxCode;
        settings.NotificationEmail = notificationEmail;
        settings.BankBin = bankBin;
        settings.BankName = bankName;
        settings.BankAccountNumber = bankAccountNumber;
        settings.BankAccountName = bankAccountName;

        await repository.SaveChangesAsync(cancellationToken);
    }

    private static string? TrimToNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string? ValidatePhone(string? raw, string field, Dictionary<string, string[]> errors)
    {
        var trimmed = TrimToNull(raw);
        if (trimmed is null)
        {
            return null;
        }

        var normalized = PhoneNumber.Normalize(trimmed);
        if (normalized is null)
        {
            errors[field] = ["Enter a valid phone number."];
        }

        return normalized;
    }

    private static string? ValidateEmail(string? raw, string field, Dictionary<string, string[]> errors)
    {
        var trimmed = TrimToNull(raw);
        if (trimmed is null)
        {
            return null;
        }

        if (!EmailValidation.IsValid(trimmed))
        {
            errors[field] = ["Enter a valid email address."];
        }

        return trimmed;
    }

    [GeneratedRegex("^[0-9]{10}(-[0-9]{3})?$", RegexOptions.CultureInvariant)]
    private static partial Regex TaxCodePattern();

    [GeneratedRegex("^[0-9]{6}$", RegexOptions.CultureInvariant)]
    private static partial Regex BankBinPattern();

    [GeneratedRegex("^[A-Za-z0-9]{6,19}$", RegexOptions.CultureInvariant)]
    private static partial Regex BankAccountNumberPattern();
}
