using Shop.Domain.Repairs;
using Shop.Domain.Stock;

namespace Shop.Application.Repairs;

public interface IRepairRepository
{
    Task<string?> FindCodeAsync(Guid requestId, CancellationToken cancellationToken);

    Task<Serial?> FindSerialAsync(string number, CancellationToken cancellationToken);

    Task<bool> IsChatHandoffAsync(Guid sessionId, CancellationToken cancellationToken);

    Task<bool> TryAddAsync(RepairTicket ticket, CancellationToken cancellationToken);

    Task<RepairTrackingDto?> LookUpAsync(string code, string phone, DateOnly today, CancellationToken cancellationToken);

    Task<AdminRepairListDto> SearchAsync(AdminRepairQuery query, DateOnly today, CancellationToken cancellationToken);

    Task<AdminRepairDetailDto?> GetDetailAsync(int id, DateOnly today, CancellationToken cancellationToken);

    Task<RepairTicket?> FindForUpdateAsync(int id, CancellationToken cancellationToken);

    Task SaveChangesAsync(CancellationToken cancellationToken);
}
