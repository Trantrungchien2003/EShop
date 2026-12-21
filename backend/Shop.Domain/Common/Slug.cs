namespace Shop.Domain.Common;

/// <summary>The part of a URL that names a page: lowercase letters without accents, digits and single hyphens.</summary>
public static class Slug
{
    public const int MaxLength = 120;

    public const string Pattern = "^[a-z0-9]+(-[a-z0-9]+)*$";
}
