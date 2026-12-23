using Shop.Domain.Common;

namespace Shop.Domain.Banners;

public class BannerTranslation
{
    public int BannerId { get; private set; }
    public Language Language { get; init; }
    public string Title { get; set; } = "";
    public string? Subtitle { get; set; }
    public string? LinkPath { get; set; }

    public static bool IsValidLink(Language language, string? path) =>
        string.IsNullOrEmpty(path) || (path.Length <= 300
        && path.StartsWith(language == Language.Vi ? "/vi/" : "/en/", StringComparison.Ordinal)
        && !path.Contains("//", StringComparison.Ordinal) && !path.Contains('\\') && !path.Contains(':')
        && !path.Any(c => char.IsWhiteSpace(c) || char.IsControl(c)));
}
