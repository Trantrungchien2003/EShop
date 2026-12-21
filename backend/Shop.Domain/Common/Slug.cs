namespace Shop.Domain.Common;

/// <summary>The part of a URL that names a page: lowercase letters without accents, digits and single hyphens.</summary>
public static class Slug
{
    public const int MaxLength = 120;

    public const string Pattern = "^[a-z0-9]+(-[a-z0-9]+)*$";

    /// <summary>
    /// "Máy in nhiệt 80mm" becomes "may-in-nhiet-80mm". Empty when the text has no letters or digits.
    /// The product form does the same in <c>frontend/lib/slug.ts</c>.
    /// </summary>
    public static string Create(string text)
    {
        var characters = SearchText.Normalize(text)
            .Select(character => char.IsAsciiLetterLower(character) || char.IsAsciiDigit(character) ? character : '-');
        var slug = string.Join('-', string.Concat(characters).Split('-', StringSplitOptions.RemoveEmptyEntries));
        return slug.Length > MaxLength ? slug[..MaxLength].TrimEnd('-') : slug;
    }
}
