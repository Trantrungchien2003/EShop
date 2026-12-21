using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Products;

/// <summary>What a customer asks for in a product list.</summary>
public sealed record CatalogQuery
{
    [Required]
    public Language? Language { get; init; }

    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
