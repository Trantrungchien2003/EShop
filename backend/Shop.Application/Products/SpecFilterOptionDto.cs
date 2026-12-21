namespace Shop.Application.Products;

/// <summary>A specification choice in the filter panel with the number of matching products.</summary>
public sealed record SpecFilterOptionDto(string Value, int Count);
