using System.ComponentModel.DataAnnotations;
using Shop.Domain.Products;

namespace Shop.Application.Discounts;

/// <summary>What to show in the administrators' discount list.</summary>
public sealed record DiscountQuery
{
    public DiscountStatus? Status { get; init; }

    /// <summary>Words from the product name in either language or from the SKU, with or without accents, in any order.</summary>
    [MaxLength(100)]
    public string? Search { get; init; }

    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
