namespace Shop.Application.ProductImports;

/// <param name="Number">The row number as Excel shows it.</param>
/// <param name="Cells">May be shorter than the header.</param>
public sealed record ImportRow(int Number, IReadOnlyList<ImportCell> Cells);
