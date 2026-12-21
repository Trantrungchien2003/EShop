namespace Shop.Application.ProductImports;

/// <param name="Column">The Vietnamese header.</param>
public sealed record ProductImportErrorDto(string Column, ProductImportErrorCode Code);
