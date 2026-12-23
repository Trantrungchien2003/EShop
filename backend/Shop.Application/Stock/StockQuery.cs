namespace Shop.Application.Stock;

public sealed record StockQuery : StockPageQuery
{
    public string? Search { get; init; }
}
