using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Shop.Application.Banners;

public sealed record SaveBannerRequest([Required] BannerText Vi, [Required] BannerText En,
    [property: JsonRequired] DateTimeOffset StartAt,
    [property: JsonRequired] DateTimeOffset EndAt,
    [property: JsonRequired][Range(0, 999)] int SortOrder,
    [property: JsonRequired] bool IsActive,
    byte[]? Version = null);
