namespace Shop.Application.ProductImports;

/// <summary>Why a file as a whole cannot be used.</summary>
public enum ProductImportFileProblem
{
    Unreadable,
    NotUtf8,
    NoSkuColumn,
    RepeatedColumn,
    NoRows,
    TooManyRows,
}
