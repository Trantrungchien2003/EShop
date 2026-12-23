namespace Shop.Application.Stock;

public interface ISerialRepository
{
    Task<StockOrderListDto> GetPendingAsync(StockPageQuery query, CancellationToken cancellationToken);

    Task<SerialLookupDto?> LookupAsync(string serialNumber, CancellationToken cancellationToken);
}
