namespace Shop.Application.ProductImports;

/// <param name="Problem">Set when the file could not be read. There are no rows then.</param>
/// <param name="Rows">Without the header and without blank rows.</param>
public sealed record ImportTable(
    ProductImportFileProblem? Problem, IReadOnlyList<string> Headers, IReadOnlyList<ImportRow> Rows)
{
    public ImportTable(ProductImportFileProblem problem)
        : this(problem, [], [])
    {
    }
}
