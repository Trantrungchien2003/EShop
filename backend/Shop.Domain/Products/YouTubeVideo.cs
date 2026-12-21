namespace Shop.Domain.Products;

/// <summary>Recognizes YouTube video links and builds their canonical watch URL.</summary>
public static class YouTubeVideo
{
    public const int IdLength = 11;

    private static readonly char[] _authorityDelimiters = ['/', '?', '#'];

    private static readonly string[] _segmentPrefixes = ["/shorts/", "/embed/", "/live/"];

    /// <summary>
    /// Extracts the 11-character video ID from a YouTube link, or returns null when the link is not recognized.
    /// </summary>
    public static string? FindId(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return null;
        }

        var trimmed = url.Trim();
        var schemeEnd = trimmed.IndexOf("://", StringComparison.Ordinal);
        if (schemeEnd < 0)
        {
            return null;
        }

        var authorityStart = schemeEnd + 3;
        var authorityEnd = trimmed.IndexOfAny(_authorityDelimiters, authorityStart);
        var authority = authorityEnd < 0 ? trimmed[authorityStart..] : trimmed[authorityStart..authorityEnd];
        if (authority.Contains('@', StringComparison.Ordinal) || authority.Contains('\\', StringComparison.Ordinal))
        {
            return null;
        }

        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp)
            || !uri.IsDefaultPort
            || !string.IsNullOrEmpty(uri.UserInfo))
        {
            return null;
        }

        string? candidate;
        if (uri.Host.Equals("youtu.be", StringComparison.OrdinalIgnoreCase))
        {
            var path = TrimSingleTrailingSlash(uri.AbsolutePath);
            candidate = path.StartsWith('/') ? path[1..] : null;
        }
        else if (uri.Host.Equals("youtube.com", StringComparison.OrdinalIgnoreCase)
            || uri.Host.Equals("www.youtube.com", StringComparison.OrdinalIgnoreCase)
            || uri.Host.Equals("m.youtube.com", StringComparison.OrdinalIgnoreCase))
        {
            candidate = ExtractFromYouTubeHost(uri.AbsolutePath, uri.Query);
        }
        else
        {
            return null;
        }

        return IsValidId(candidate) ? candidate : null;
    }

    public static string ToUrl(string id) => $"https://www.youtube.com/watch?v={id}";

    public static bool IsValidId(string? id)
    {
        if (id is not { Length: IdLength })
        {
            return false;
        }

        foreach (var character in id)
        {
            if (!char.IsAsciiLetterOrDigit(character) && character is not ('_' or '-'))
            {
                return false;
            }
        }

        return true;
    }

    private static string TrimSingleTrailingSlash(string path) =>
        path.Length > 1 && path.EndsWith('/') ? path[..^1] : path;

    private static string? ExtractFromYouTubeHost(string absolutePath, string query)
    {
        if (absolutePath.Equals("/watch", StringComparison.Ordinal))
        {
            return ExtractQueryVideoId(query);
        }

        var path = TrimSingleTrailingSlash(absolutePath);
        foreach (var prefix in _segmentPrefixes)
        {
            if (path.StartsWith(prefix, StringComparison.Ordinal))
            {
                return path[prefix.Length..];
            }
        }

        return null;
    }

    private static string? ExtractQueryVideoId(string query)
    {
        if (query.Length <= 1 || !query.StartsWith('?'))
        {
            return null;
        }

        string? found = null;
        foreach (var part in query[1..].Split('&'))
        {
            var equalsIndex = part.IndexOf('=', StringComparison.Ordinal);
            if (equalsIndex <= 0)
            {
                continue;
            }

            if (part[..equalsIndex].Equals("v", StringComparison.Ordinal))
            {
                if (found is not null)
                {
                    return null;
                }

                found = part[(equalsIndex + 1)..];
            }
        }

        return found;
    }
}
