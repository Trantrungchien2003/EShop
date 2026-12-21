namespace Shop.Application.ProductImports;

/// <param name="Text">Trimmed. Empty for a cell without content.</param>
/// <param name="Number">Only for Excel cells that hold a number, whose value is certain. Text needs parsing.</param>
/// <param name="IsBroken">The cell shows an error such as #REF!.</param>
public readonly record struct ImportCell(string Text, decimal? Number = null, bool IsBroken = false)
{
    public bool IsBlank => !IsBroken && string.IsNullOrEmpty(Text);
}
