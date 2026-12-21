using Shop.Application.Products;

namespace Shop.Application.ProductImports;

/// <param name="Field">The request field in JSON form, for example <c>vi.slug</c>.</param>
/// <param name="Header">Vietnamese, because administrators see it.</param>
/// <param name="Help">Shown in the template.</param>
/// <param name="Read">Puts a cell that is not blank into the request. Null when the text cannot be used.</param>
/// <param name="ReadError">The code to report when <paramref name="Read"/> returns null.</param>
/// <param name="Show">The value as people read it. Empty when there is none.</param>
/// <param name="IsRequired">For a new product.</param>
public sealed record ProductImportColumn(
    string Field,
    string Header,
    string Help,
    string Example,
    Func<SaveProductRequest, ImportCell, ProductImportOptions, SaveProductRequest?> Read,
    ProductImportErrorCode ReadError,
    Func<SaveProductRequest, ProductImportOptions, string> Show,
    bool IsRequired = false);
