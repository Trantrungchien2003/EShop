namespace Shop.Application.ProductImports;

/// <param name="Number">The row number as Excel shows it.</param>
/// <param name="Changes">Empty for unchanged and invalid rows.</param>
/// <param name="Errors">Only for invalid rows.</param>
public sealed record ProductImportRowDto(
    int Number,
    string Sku,
    string Name,
    ProductImportAction Action,
    IReadOnlyList<ProductImportChangeDto> Changes,
    IReadOnlyList<ProductImportErrorDto> Errors);
