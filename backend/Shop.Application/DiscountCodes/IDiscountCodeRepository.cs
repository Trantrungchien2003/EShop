using Shop.Domain.DiscountCodes;

namespace Shop.Application.DiscountCodes;

public interface IDiscountCodeRepository
{
    Task<DiscountCodePage> ListAsync(string? search, string? status, int page, DateTimeOffset now, CancellationToken cancellationToken);
    Task<DiscountCodeDetail?> GetDetailAsync(int id, DateTimeOffset now, CancellationToken cancellationToken);
    Task<DiscountCode?> FindAsync(int id, CancellationToken cancellationToken);
    Task<DiscountCode?> FindByCodeAsync(string code, CancellationToken cancellationToken);
    Task<bool> HasOrdersAsync(int id, CancellationToken cancellationToken);
    void Add(DiscountCode code);
    void Remove(DiscountCode code);
    Task SaveAsync(CancellationToken cancellationToken);
}
