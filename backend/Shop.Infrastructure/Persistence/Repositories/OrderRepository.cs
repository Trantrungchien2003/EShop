using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Orders;
using Shop.Domain.Orders;

namespace Shop.Infrastructure.Persistence.Repositories;

public class OrderRepository(ShopDbContext context) : IOrderRepository
{
    public Task<Order?> FindByRequestIdAsync(Guid requestId, CancellationToken cancellationToken) =>
        QueryWithDetails()
            .SingleOrDefaultAsync(order => order.RequestId == requestId, cancellationToken);

    public Task<Order?> FindByCodeAndPhoneAsync(string code, string phone, CancellationToken cancellationToken) =>
        QueryWithDetails()
            .SingleOrDefaultAsync(order => order.Code == code && order.Phone == phone, cancellationToken);

    public async Task<bool> TryAddAsync(Order order, CancellationToken cancellationToken)
    {
        context.Orders.Add(order);
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
            return true;
        }
        catch (DuplicateValueException)
        {
            foreach (var item in order.Items.ToArray())
            {
                context.Entry(item).State = EntityState.Detached;
            }

            foreach (var log in order.Logs.ToArray())
            {
                context.Entry(log).State = EntityState.Detached;
            }

            context.Entry(order).State = EntityState.Detached;
            return false;
        }
    }

    private IQueryable<Order> QueryWithDetails() =>
        context.Orders
            .AsNoTracking()
            .Include(order => order.Items)
            .Include(order => order.Logs)
            .AsSplitQuery();
}
