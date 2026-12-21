using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Products;

/// <summary>What to show in the administrators' product list.</summary>
public sealed record ProductQuery
{
    /// <summary>Words from the name in either language or from the SKU, with or without accents, in any order.</summary>
    [MaxLength(100)]
    public string? Search { get; init; }

    public int? CategoryId { get; init; }

    public int? BrandId { get; init; }

    public bool? IsActive { get; init; }

    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
