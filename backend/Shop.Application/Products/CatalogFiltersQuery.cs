using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Products;

/// <summary>What a customer asks for when loading the filter panel.</summary>
public sealed record CatalogFiltersQuery
{
    public int? CategoryId { get; init; }

    [MaxLength(100)]
    public string? Search { get; init; }

    public bool OnSale { get; init; }
}
