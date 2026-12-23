using Shop.Application.Common;
using Shop.Domain.DiscountCodes;

namespace Shop.Application.DiscountCodes;

public class DiscountCodeService(IDiscountCodeRepository repository, TimeProvider clock)
{
    public Task<DiscountCodePage> ListAsync(string? search, string? status, int page, CancellationToken cancellationToken)
    {
        if (status is not (null or "" or "running" or "ended" or "inactive" or "upcoming" or "usedUp"))
        {
            throw new InvalidValueException(new Dictionary<string, string[]> { ["status"] = ["Unknown status."] });
        }

        return repository.ListAsync(search?.Trim(), status, Math.Clamp(page, 1, int.MaxValue / 20), clock.GetUtcNow(), cancellationToken);
    }

    public Task<DiscountCodeDetail?> GetAsync(int id, CancellationToken cancellationToken) =>
        repository.GetDetailAsync(id, clock.GetUtcNow(), cancellationToken);

    public async Task<int?> SaveAsync(int? id, SaveDiscountCodeRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var code = id.HasValue ? await repository.FindAsync(id.Value, cancellationToken)
            : new DiscountCode { CreatedAt = clock.GetUtcNow() };
        if (code == null)
        {
            return null;
        }
        var used = code.UsedCount > 0 || (id.HasValue && await repository.HasOrdersAsync(code.Id, cancellationToken));
        DiscountCodeValidator.Validate(request, code, used);
        if (id.HasValue && !code.Version.SequenceEqual(request.Version!))
        {
            throw new OutdatedVersionException("The discount code has changed.");
        }

        code.Code = DiscountCode.Normalize(request.Code);
        code.Kind = request.Kind!.Value;
        code.Percent = request.Percent;
        code.AmountVnd = request.AmountVnd;
        code.AmountUsd = request.AmountUsd;
        code.MinOrderVnd = request.MinOrderVnd;
        code.MinOrderUsd = request.MinOrderUsd;
        code.StartAt = request.StartAt!.Value;
        code.EndAt = request.EndAt!.Value;
        code.MaxUses = request.MaxUses;
        code.IsActive = request.IsActive;
        code.Note = request.Note?.Trim();
        if (!id.HasValue)
        {
            repository.Add(code);
        }
        await repository.SaveAsync(cancellationToken);
        return code.Id;
    }

    public async Task<bool?> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var code = await repository.FindAsync(id, cancellationToken);
        if (code == null)
        {
            return null;
        }
        if (code.UsedCount > 0 || await repository.HasOrdersAsync(id, cancellationToken))
        {
            return false;
        }
        repository.Remove(code);
        await repository.SaveAsync(cancellationToken);
        return true;
    }
}
