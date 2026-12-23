using Shop.Domain.Common;

namespace Shop.Application.Customers;

public interface IResellerService
{
    Task<ResellerPage> ListAsync(string? search, int page, int pageSize, CancellationToken cancellationToken);
    Task<bool> SetLevelAsync(int userId, int? level, CancellationToken cancellationToken);
    Task<ResellerPricesDto> GetPricesAsync(string ids, CurrencyCode currency, CancellationToken cancellationToken);
}
