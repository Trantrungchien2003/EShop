namespace Shop.Application.ProductImports;

/// <summary>Reads and writes the files that administrators fill in.</summary>
public interface IProductImportFile
{
    /// <summary>Reads an .xlsx or CSV file. The first row holds the headers.</summary>
    ImportTable Read(Stream content, int maxRows);

    /// <summary>An empty .xlsx file with these columns and a page that explains them.</summary>
    byte[] CreateTemplate(
        IReadOnlyList<ProductImportColumn> columns, IReadOnlyList<string> categories, IReadOnlyList<string> brands);
}
