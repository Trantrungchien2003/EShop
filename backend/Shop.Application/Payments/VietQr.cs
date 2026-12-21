using System.Globalization;
using System.Text;

namespace Shop.Application.Payments;

/// <summary>Builds VietQR (NAPAS 247 / EMVCo) QR code payloads for VND bank transfers.</summary>
public static class VietQr
{
    private const string NapasGuid = "A000000727";

    private const string TransferToAccountService = "QRIBFTTA";

    private const string VndCurrencyCode = "704";

    private const string VietnamCountryCode = "VN";

    public static string Build(string bankBin, string accountNumber, decimal amount, string content)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(bankBin);
        ArgumentException.ThrowIfNullOrWhiteSpace(accountNumber);
        ArgumentException.ThrowIfNullOrWhiteSpace(content);

        var wholeAmount = decimal.Round(amount, 0, MidpointRounding.AwayFromZero);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(wholeAmount, 0m, nameof(amount));

        var beneficiary = Field("00", bankBin) + Field("01", accountNumber);
        var merchantAccount = Field("00", NapasGuid)
            + Field("01", beneficiary)
            + Field("02", TransferToAccountService);
        var additionalData = Field("08", content);

        var body = string.Concat(
            Field("00", "01"),
            Field("01", "12"),
            Field("38", merchantAccount),
            Field("53", VndCurrencyCode),
            Field("54", wholeAmount.ToString("0", CultureInfo.InvariantCulture)),
            Field("58", VietnamCountryCode),
            Field("62", additionalData),
            "6304");

        var crc = ComputeCrc(body);
        return string.Concat(body, crc.ToString("X4", CultureInfo.InvariantCulture));
    }

    /// <summary>Computes CRC-16/CCITT-FALSE (polynomial 0x1021, initial value 0xFFFF).</summary>
    public static ushort ComputeCrc(string text)
    {
        ArgumentNullException.ThrowIfNull(text);

        ushort crc = 0xFFFF;
        foreach (var value in Encoding.UTF8.GetBytes(text))
        {
            crc ^= (ushort)(value << 8);
            for (var bit = 0; bit < 8; bit++)
            {
                crc = (crc & 0x8000) != 0
                    ? (ushort)((crc << 1) ^ 0x1021)
                    : (ushort)(crc << 1);
            }
        }

        return crc;
    }

    private static string Field(string tag, string value)
    {
        var length = Encoding.UTF8.GetByteCount(value);
        if (length > 99)
        {
            throw new ArgumentOutOfRangeException(nameof(value), "EMV QR field length cannot exceed 99 bytes.");
        }

        return string.Concat(tag, length.ToString("D2", CultureInfo.InvariantCulture), value);
    }
}
