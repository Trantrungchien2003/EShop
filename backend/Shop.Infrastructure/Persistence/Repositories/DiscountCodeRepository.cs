using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.DiscountCodes;
using Shop.Domain.DiscountCodes;

namespace Shop.Infrastructure.Persistence.Repositories;

public class DiscountCodeRepository(ShopDbContext context) : IDiscountCodeRepository
{
    public async Task<DiscountCodePage> ListAsync(string? search, string? status, int page, DateTimeOffset now, CancellationToken cancellationToken)
    {
        const int PageSize = 20;
        var query = WithStatus(now);
        if (!string.IsNullOrEmpty(search))
        {
            query = query.Where(x => x.Code.Code.Contains(search));
        }
        if (!string.IsNullOrEmpty(status))
        {
            query = query.Where(x => x.Status == status);
        }
        var total = await query.CountAsync(cancellationToken);
        var rows = await query.OrderByDescending(x => x.Code.Id).Skip((page - 1) * PageSize).Take(PageSize).ToListAsync(cancellationToken);
        return new([.. rows.Select(x => DiscountCodeSummary.From(x.Code, x.Status))], total, page, PageSize);
    }

    public async Task<DiscountCodeDetail?> GetDetailAsync(int id, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var row = await WithStatus(now).SingleOrDefaultAsync(x => x.Code.Id == id, cancellationToken);
        return row == null ? null : new(DiscountCodeSummary.From(row.Code, row.Status), row.Code.Note, row.Code.Version);
    }

    private IQueryable<CodeWithStatus> WithStatus(DateTimeOffset now) =>
        context.DiscountCodes.AsNoTracking().Select(code => new CodeWithStatus
        {
            Code = code,
            Status = !code.IsActive ? "inactive" : now < code.StartAt ? "upcoming" : now >= code.EndAt ? "ended"
                : code.UsedCount >= code.MaxUses ? "usedUp" : "running"
        });

    private sealed class CodeWithStatus
    {
        public required DiscountCode Code { get; init; }
        public required string Status { get; init; }
    }

    public Task<DiscountCode?> FindAsync(int id, CancellationToken cancellationToken) =>
        context.DiscountCodes.SingleOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<DiscountCode?> FindByCodeAsync(string code, CancellationToken cancellationToken) =>
        context.DiscountCodes.SingleOrDefaultAsync(x => x.Code == code, cancellationToken);

    public Task<bool> HasOrdersAsync(int id, CancellationToken cancellationToken) =>
        context.Orders.AnyAsync(x => x.DiscountCodeId == id, cancellationToken);

    public void Add(DiscountCode code) => context.DiscountCodes.Add(code);

    public void Remove(DiscountCode code) => context.DiscountCodes.Remove(code);

    public async Task SaveAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
        }
        catch (DuplicateValueException)
        {
            throw new DuplicateValueException(["code"]);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The discount code has changed.", exception);
        }
    }
}
