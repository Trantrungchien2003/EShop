using System.Globalization;
using System.Text;

namespace Shop.Domain.Common;

/// <summary>
/// Prepares text for accent-insensitive search. Apply it to stored names and to what the customer types.
/// </summary>
public static class SearchText
{
    public static string Normalize(string text)
    {
        ArgumentNullException.ThrowIfNull(text);

        var result = new StringBuilder(text.Length);
        foreach (var character in text.ToLowerInvariant().Normalize(NormalizationForm.FormD))
        {
            if (char.IsWhiteSpace(character))
            {
                if (result.Length > 0 && result[^1] != ' ')
                {
                    result.Append(' ');
                }
            }
            else if (CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
            {
                // Unicode treats đ as its own letter, so removing accents does not change it.
                result.Append(character == 'đ' ? 'd' : character);
            }
        }

        return result.ToString().TrimEnd().Normalize(NormalizationForm.FormC);
    }
}
