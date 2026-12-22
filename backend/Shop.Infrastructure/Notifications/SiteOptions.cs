namespace Shop.Infrastructure.Notifications;

/// <summary>Public storefront and admin URL settings bound from the <c>Site</c> configuration section.</summary>
public sealed class SiteOptions
{
    public const string SectionName = "Site";

    public string BaseUrl { get; set; } = string.Empty;
}
