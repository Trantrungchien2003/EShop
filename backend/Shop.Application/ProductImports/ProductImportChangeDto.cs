namespace Shop.Application.ProductImports;

/// <param name="Column">The Vietnamese header.</param>
/// <param name="Before">Null for a new product. The values are ready to show.</param>
public sealed record ProductImportChangeDto(string Column, string? Before, string After);
