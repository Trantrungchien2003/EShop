using System.Collections.Concurrent;
using PdfSharp.Fonts;

namespace Shop.Infrastructure.Quotes;

/// <summary>
/// Serves Be Vietnam Pro (SIL Open Font License, see Fonts/OFL.txt), the font of the storefront, from the
/// assembly. PDFsharp has no fonts of its own outside Windows, and Vietnamese needs a font that has its letters.
/// </summary>
public sealed class QuoteFontResolver : IFontResolver
{
    public const string FamilyName = "Be Vietnam Pro";

    private const string RegularFace = "BeVietnamPro-Regular";

    private const string SemiBoldFace = "BeVietnamPro-SemiBold";

    private static readonly Lock _installLock = new();

    private static readonly ConcurrentDictionary<string, byte[]> _fonts = new();

    /// <summary>PDFsharp keeps one resolver for the whole process, so set it once before the first quote.</summary>
    public static void Install()
    {
        lock (_installLock)
        {
            GlobalFontSettings.FontResolver ??= new QuoteFontResolver();
        }
    }

    public FontResolverInfo ResolveTypeface(string familyName, bool bold, bool italic) =>
        new(bold ? SemiBoldFace : RegularFace, mustSimulateBold: false, mustSimulateItalic: italic);

    public byte[] GetFont(string faceName) => _fonts.GetOrAdd(faceName, LoadFont);

    private static byte[] LoadFont(string faceName)
    {
        var name = $"{typeof(QuoteFontResolver).Namespace}.Fonts.{faceName}.ttf";
        using var stream = typeof(QuoteFontResolver).Assembly.GetManifestResourceStream(name)
            ?? throw new InvalidOperationException($"The font {name} is not embedded in the assembly.");
        using var copy = new MemoryStream();
        stream.CopyTo(copy);
        return copy.ToArray();
    }
}
