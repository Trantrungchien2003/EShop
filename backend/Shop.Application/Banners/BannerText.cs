using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Banners;

public sealed record BannerText(
    [Required,
    MaxLength(60)] string Title, [MaxLength(80)] string? Subtitle,
    string? LinkPath);
