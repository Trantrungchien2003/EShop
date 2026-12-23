using Shop.Application.Common;

namespace Shop.Application.Files;

/// <summary>
/// What may be uploaded. Files are recognized by their first bytes, because the name and the type sent by the browser
/// can say anything. The limits are repeated in <c>frontend/features/products/file-rules.ts</c>.
/// </summary>
public static class FileRules
{
    public const long MaxImageBytes = 5 * 1024 * 1024;

    public const long MaxDownloadBytes = 200 * 1024 * 1024;

    /// <summary>For Excel and CSV files with products.</summary>
    public const long MaxImportBytes = 5 * 1024 * 1024;

    /// <summary>For each product.</summary>
    public const int MaxImages = 20;

    /// <summary>For each product.</summary>
    public const int MaxDownloads = 20;

    public const int MaxFileNameLength = 200;

    private const int HeaderLength = 12;

    public static async Task<string> ValidateImageAsync(UploadedFile file, CancellationToken cancellationToken)
    {
        if (file.Length > MaxImageBytes)
        {
            throw InvalidFile($"An image has at most {MaxImageBytes} bytes.");
        }

        return await FindImageExtensionAsync(file.Content, cancellationToken)
            ?? throw InvalidFile("The file is not a JPEG, PNG or WebP image.");

        static InvalidValueException InvalidFile(string message) =>
            new(new Dictionary<string, string[]> { ["file"] = [message] });
    }

    // SVG is missing on purpose: it can contain scripts.
    private static readonly (string Extension, Func<byte[], bool> IsMatch)[] _imageTypes =
    [
        (".jpg", header => StartsWith(header, [0xFF, 0xD8, 0xFF])),
        (".png", header => StartsWith(header, [0x89, .. "PNG\r\n"u8, 0x1A, .. "\n"u8])),
        (".webp", header => StartsWith(header, "RIFF"u8) && header.AsSpan(8).StartsWith("WEBP"u8)),
    ];

    private static readonly Dictionary<string, Func<byte[], bool>> _downloadTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".zip"] = header => StartsWith(header, [.. "PK"u8, 0x03, 0x04]),
        [".rar"] = header => StartsWith(header, [.. "Rar!"u8, 0x1A, 0x07]),
        [".7z"] = header => StartsWith(header, [.. "7z"u8, 0xBC, 0xAF, 0x27, 0x1C]),
        [".exe"] = header => StartsWith(header, "MZ"u8),
        [".msi"] = header => StartsWith(header, [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]),
        [".pdf"] = header => StartsWith(header, "%PDF-"u8),
    };

    /// <returns>The extension that belongs to the content, or null when it is not an accepted image.</returns>
    public static async Task<string?> FindImageExtensionAsync(Stream content, CancellationToken cancellationToken)
    {
        var header = await ReadHeaderAsync(content, cancellationToken);
        return _imageTypes.FirstOrDefault(type => type.IsMatch(header)).Extension;
    }

    /// <returns>The extension of the name, or null when it is not accepted or does not belong to the content.</returns>
    public static async Task<string?> FindDownloadExtensionAsync(
        string fileName, Stream content, CancellationToken cancellationToken)
    {
        var extension = Path.GetExtension(fileName);
        return _downloadTypes.TryGetValue(extension, out var isMatch)
            && isMatch(await ReadHeaderAsync(content, cancellationToken))
                ? extension.ToLowerInvariant()
                : null;
    }

    /// <summary>
    /// Makes a name safe to offer to customers: no folders, no characters that Windows refuses, not too long.
    /// </summary>
    public static string CleanFileName(string fileName)
    {
        var name = fileName[(fileName.LastIndexOfAny(['/', '\\']) + 1)..];
        name = string.Concat(name.Select(character =>
            char.IsControl(character) || "<>:\"|?*".Contains(character, StringComparison.Ordinal) ? '-' : character));
        var extension = Path.GetExtension(name);
        var title = Path.GetFileNameWithoutExtension(name).Trim();
        var maxLength = Math.Max(0, MaxFileNameLength - extension.Length);
        return $"{(title.Length > maxLength ? title[..maxLength] : title)}{extension}";
    }

    private static bool StartsWith(byte[] header, ReadOnlySpan<byte> signature) =>
        header.AsSpan().StartsWith(signature);

    private static async Task<byte[]> ReadHeaderAsync(Stream content, CancellationToken cancellationToken)
    {
        // Files shorter than this keep zeros at the end, which match no type.
        var header = new byte[HeaderLength];
        await content.ReadAtLeastAsync(header, HeaderLength, throwOnEndOfStream: false, cancellationToken);
        content.Position = 0;
        return header;
    }
}
