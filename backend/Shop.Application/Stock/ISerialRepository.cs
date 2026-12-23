using Shop.Application.Warranties;
using Shop.Domain.Common;

namespace Shop.Application.Stock;

public interface ISerialRepository
{
    Task<StockOrderListDto> GetPendingAsync(StockPageQuery query, CancellationToken cancellationToken);

    Task<SerialLookupDto?> LookupAsync(string serialNumber, DateOnly today, CancellationToken cancellationToken);

    Task<WarrantyLookupDto?> LookUpWarrantyAsync(
        string serialNumber, Language language, DateOnly today, CancellationToken cancellationToken);
}
