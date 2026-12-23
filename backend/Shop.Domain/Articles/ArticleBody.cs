using System.Text.RegularExpressions;

namespace Shop.Domain.Articles;

public static partial class ArticleBody
{
    public const int MaxProducts = 24;

    [GeneratedRegex(@"^\[\[product:([^\]]{1,50})\]\]$")]
    private static partial Regex Product();

    [GeneratedRegex(@"^!\[[^\]]*\]\((.*)\)$")]
    private static partial Regex Picture();

    [GeneratedRegex(@"\[[^\[\]]+\]\(([^()]*(?:\([^()]*\)[^()]*)*)\)", RegexOptions.NonBacktracking)]
    private static partial Regex Link();

    private static IEnumerable<string> Lines(string body) =>
        body.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries).Select(line => line.TrimEnd());

    public static IReadOnlyList<string> FindProductSkus(string body)
    {
        var skus = Lines(body).Select(line => Product().Match(line)).Where(m => m.Success)
            .Select(m => m.Groups[1].Value).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        if (skus.Count > MaxProducts) throw new ArgumentException($"Tối đa {MaxProducts} sản phẩm khác nhau trong mỗi bản dịch.");
        return skus;
    }

    public static IEnumerable<string> FindImagePaths(string body) =>
        Lines(body).Select(line => Picture().Match(line)).Where(m => m.Success).Select(m => m.Groups[1].Value);

    public static IEnumerable<string> FindLinkTargets(string body) =>
        Lines(body).Where(line => !Picture().IsMatch(line) && !Product().IsMatch(line))
            .SelectMany(line => Link().Matches(line)).Select(m => m.Groups[1].Value);

    public static bool IsAllowedLink(string target)
    {
        if (target.Contains('\\') || target.Any(char.IsWhiteSpace) || target.Any(char.IsControl)) return false;
        if (target.StartsWith('/')) return !target.StartsWith("//", StringComparison.Ordinal);
        return target.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
            && Uri.TryCreate(target, UriKind.Absolute, out var uri) && uri.Host.Length > 0;
    }
}
