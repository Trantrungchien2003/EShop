using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Application.Stock;

public interface IStockRepository
{
    Task<StockListDto> SearchAsync(StockQuery query, CancellationToken cancellationToken);

    Task<StockHistoryDto?> GetHistoryAsync(int productId, StockPageQuery query, CancellationToken cancellationToken);

    Task<Product?> FindForUpdateAsync(int productId, CancellationToken cancellationToken);

    Task<List<Serial>> FindSerialsAsync(string[] numbers, CancellationToken cancellationToken);

    void AddSerials(IEnumerable<Serial> serials);

    /// <summary>Save stock, movement and serials together. Discard changes and return false on version conflicts.</summary>
    Task<bool> TrySaveAsync(CancellationToken cancellationToken);
}
