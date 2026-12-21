namespace Shop.Application.ProductImports;

/// <summary>What an import will do, or has done.</summary>
/// <param name="Problem">Set when the file as a whole cannot be used. There are no rows then.</param>
/// <param name="UnknownColumns">Headers that were skipped.</param>
public sealed record ProductImportDto(
    ProductImportFileProblem? Problem,
    IReadOnlyList<string> UnknownColumns,
    IReadOnlyList<ProductImportRowDto> Rows)
{
    public int CreatedCount => Count(ProductImportAction.Create);

    public int UpdatedCount => Count(ProductImportAction.Update);

    public int UnchangedCount => Count(ProductImportAction.Unchanged);

    public int InvalidCount => Count(ProductImportAction.Invalid);

    private int Count(ProductImportAction action) => Rows.Count(row => row.Action == action);
}
