using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Categories;

/// <summary>The name and slug of a category in one language.</summary>
public sealed record CategoryText(
    [Required, MaxLength(100)] string Name,
    [Required, MaxLength(Slug.MaxLength), RegularExpression(Slug.Pattern)] string Slug);
