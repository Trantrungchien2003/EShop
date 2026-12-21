using System.ComponentModel.DataAnnotations;
using SlugRules = Shop.Domain.Common.Slug;

namespace Shop.Application.Products;

/// <summary>The texts of a product in one language.</summary>
/// <param name="Description">Plain text, may be empty.</param>
/// <param name="Compatibility">Plain text, one item per line, may be empty.</param>
public sealed record ProductText(
    [Required, MaxLength(200)] string Name,
    [Required, MaxLength(220), RegularExpression(SlugRules.Pattern)] string Slug,
    [Required(AllowEmptyStrings = true), MaxLength(20_000)] string Description,
    [Required(AllowEmptyStrings = true), MaxLength(5_000)] string Compatibility = "");
