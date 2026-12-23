using Shop.Domain.Products;

namespace Shop.Application.Stock;

public interface IStockRepository
{
    Task<StockListDto> SearchAsync(StockQuery query, CancellationToken cancellationToken);

    Task<StockHistoryDto?> GetHistoryAsync(int productId, StockPageQuery query, CancellationToken cancellationToken);

    Task<Product?> FindForUpdateAsync(int productId, CancellationToken cancellationToken);

    /// <summary>Save stock and its movement together. On a version conflict discard both and return false.</summary>
    Task<bool> TrySaveAsync(CancellationToken cancellationToken);
}
