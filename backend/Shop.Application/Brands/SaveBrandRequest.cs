using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Shop.Domain.Common;

namespace Shop.Application.Brands;

public sealed record SaveBrandRequest(
    [Required, MaxLength(100)] string Name,
    [Required, MaxLength(Slug.MaxLength), RegularExpression(Slug.Pattern)] string Slug,
    [property: JsonRequired] bool IsActive);
