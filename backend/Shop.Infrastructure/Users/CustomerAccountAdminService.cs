using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Application.Users;
using Shop.Domain.Common;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Users;

internal sealed class CustomerAccountAdminService(ShopDbContext context, CustomerAccountService customers,
    UserManager<User> manager, TimeProvider clock) : ICustomerAccountAdminService
{
    private IQueryable<User> Accounts => context.Users.Where(u => !context.UserRoles.Any(r => r.UserId == u.Id));

    public async Task<PagedResult<CustomerAccountRow>> ListAsync(string? search, string? status, int page, int pageSize, CancellationToken ct)
    {
        pageSize = Math.Clamp(pageSize, 1, 100);
        page = Math.Clamp(page, 1, int.MaxValue / pageSize);
        var now = clock.GetUtcNow();
        var query = status switch
        {
            "locked" => Accounts.Where(u => u.LockoutEnd > now),
            "active" => Accounts.Where(u => u.LockoutEnd == null || u.LockoutEnd <= now),
            null => Accounts,
            _ => throw new InvalidValueException(new Dictionary<string, string[]> { ["status"] = ["invalid"] }),
        };
        if (search?.Trim() is { Length: > 0 } term)
        {
            var phone = PhoneNumber.NormalizePrefix(term);
            query = query.Where(u => u.Email!.Contains(term) || u.FullName!.Contains(term)
                || (phone != null && u.PhoneNumber!.StartsWith(phone)));
        }
        var count = await query.CountAsync(ct);
        var items = await query.OrderByDescending(u => u.ConsentAt).ThenByDescending(u => u.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(u => new CustomerAccountRow(u.Id, u.Email!, u.FullName, u.PhoneNumber, u.ConsentAt,
                u.ResellerLevel, u.LockoutEnd > now, context.Orders.Count(o => o.UserId == u.Id))).ToArrayAsync(ct);
        return new(items, count, page, pageSize);
    }

    public async Task<CustomerAccountDetail?> GetAsync(int id, CancellationToken ct)
    {
        var user = await Accounts.SingleOrDefaultAsync(u => u.Id == id, ct);
        if (user == null) return null;
        var orders = context.Orders.Where(o => o.UserId == id);
        var recent = await orders.OrderByDescending(o => o.CreatedAt).ThenByDescending(o => o.Id).Take(20)
            .Select(o => new CustomerOrderRow(o.Id, o.Code, o.CreatedAt, o.Status, o.Total, o.CurrencyCode)).ToArrayAsync(ct);
        var locked = user.LockoutEnd > clock.GetUtcNow();
        return new(id, user.Email!, user.FullName, user.PhoneNumber, user.ConsentAt, user.ResellerLevel,
            locked, locked ? user.LockoutEnd : null, recent, await orders.CountAsync(ct), user.ConcurrencyStamp!);
    }

    public async Task<CustomerAccountDetail?> UpdateAsync(int id, EditCustomerRequest request, CancellationToken ct)
    {
        var user = await Accounts.SingleOrDefaultAsync(u => u.Id == id, ct);
        if (user == null) return null;
        if (user.ConcurrencyStamp != request.ConcurrencyStamp) throw new OutdatedVersionException("Account changed.");
        await customers.SaveProfileAsync(user, request.FullName, request.Phone);
        return await GetAsync(id, ct);
    }

    public async Task<bool> SetLockAsync(int id, bool locked, CancellationToken ct)
    {
        var user = await Accounts.SingleOrDefaultAsync(u => u.Id == id, ct);
        if (user == null) return false;
        user.LockoutEnabled = true;
        user.LockoutEnd = locked ? DateTimeOffset.MaxValue : null;
        if (!locked) user.AccessFailedCount = 0;
        var result = locked ? await manager.UpdateSecurityStampAsync(user) : await manager.UpdateAsync(user);
        if (!result.Succeeded) throw new OutdatedVersionException("Account changed.");
        return true;
    }

    public async Task<bool> ResetLinkAsync(int id, ResetLinkRequest request, CancellationToken ct)
    {
        var email = await Accounts.Where(u => u.Id == id).Select(u => u.Email).SingleOrDefaultAsync(ct);
        if (email == null) return false;
        await customers.RequestPasswordResetAsync(new ForgotPasswordRequest(email, request.Language));
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct)
    {
        var user = await Accounts.SingleOrDefaultAsync(u => u.Id == id, ct);
        if (user == null) return false;
        await customers.DeleteAccountAsync(user);
        return true;
    }
}
