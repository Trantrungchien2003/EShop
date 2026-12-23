using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Domain.Common;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Users;

internal sealed class ResellerService(ShopDbContext context, ICustomerAccountService customers) : IResellerService
{
    private IQueryable<User> Accounts => context.Users.Where(user => !context.UserRoles.Any(role => role.UserId == user.Id));

    public async Task<ResellerPage> ListAsync(string? search, int page, int pageSize, CancellationToken cancellationToken)
    {
        pageSize = Math.Clamp(pageSize, 1, 100);
        page = Math.Clamp(page, 1, int.MaxValue / pageSize);
        var term = search?.Trim();
        var query = string.IsNullOrEmpty(term) ? Accounts.Where(user => user.ResellerLevel != null)
            : Accounts.Where(user => user.Email!.Contains(term) || user.FullName!.Contains(term));
        var count = await query.CountAsync(cancellationToken);
        var items = await query.OrderByDescending(user => user.ConsentAt).ThenByDescending(user => user.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(user => new ResellerDto(user.Id, user.Email!, user.FullName, user.ResellerLevel, user.ConsentAt))
            .ToArrayAsync(cancellationToken);
        return new(items, count, page, pageSize);
    }

    public async Task<bool> SetLevelAsync(int userId, int? level, CancellationToken cancellationToken)
    {
        if (level is < 1 or > 3)
        {
            throw new InvalidValueException(new Dictionary<string, string[]> { ["resellerLevel"] = ["Choose a level from 1 to 3."] });
        }
        // A concurrent Identity profile update must not restore the previous level.
        var stamp = Guid.NewGuid().ToString();
        return await Accounts.Where(user => user.Id == userId)
            .ExecuteUpdateAsync(update => update
                .SetProperty(user => user.ResellerLevel, level)
                .SetProperty(user => user.ConcurrencyStamp, stamp), cancellationToken) == 1;
    }

    public async Task<ResellerPricesDto> GetPricesAsync(string ids, CurrencyCode currency, CancellationToken cancellationToken)
    {
        var parts = ids.Split('.');
        var productIds = new int[parts.Length];
        for (var index = 0; index < parts.Length; index++)
        {
            if (parts.Length > 50 || !int.TryParse(parts[index], System.Globalization.CultureInfo.InvariantCulture, out productIds[index]) || productIds[index] <= 0)
            {
                throw new InvalidValueException(new Dictionary<string, string[]> { ["ids"] = ["Enter up to 50 product ids."] });
            }
        }
        var level = await customers.GetCurrentResellerLevelAsync();
        if (level is null)
        {
            return new(null, []);
        }
        var items = await context.Products.Where(product => product.IsActive && !product.IsQuoteOnly && productIds.Contains(product.Id))
            .SelectMany(product => product.ResellerPrices)
            .Where(price => price.Level == level && price.CurrencyCode == currency)
            .Select(price => new ResellerPriceItem(price.ProductId, price.Price)).ToArrayAsync(cancellationToken);
        return new(level, items);
    }
}
