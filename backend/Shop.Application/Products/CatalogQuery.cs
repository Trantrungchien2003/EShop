using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Products;

/// <summary>What a customer asks for in a product list.</summary>
public sealed record CatalogQuery
{
    [Required]
    [EnumDataType(typeof(Language))]
    public Language? Language { get; init; }

    [MaxLength(100)]
    public string? Search { get; init; }

    public int? CategoryId { get; init; }

    [MaxLength(20)]
    public int[] BrandId { get; init; } = [];

    [MaxLength(20)]
    public string[] Connectivity { get; init; } = [];

    [MaxLength(20)]
    public string[] PaperWidth { get; init; } = [];

    [MaxLength(20)]
    public string[] BarcodeType { get; init; } = [];

    public bool OnSale { get; init; }

    [Range(typeof(decimal), "0", "1000000000000")]
    public decimal? MinPrice { get; init; }

    [Range(typeof(decimal), "0", "1000000000000")]
    public decimal? MaxPrice { get; init; }

    [EnumDataType(typeof(CurrencyCode))]
    public CurrencyCode Currency { get; init; } = CurrencyCode.Vnd;

    [EnumDataType(typeof(CatalogSort))]
    public CatalogSort Sort { get; init; } = CatalogSort.Newest;

    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
