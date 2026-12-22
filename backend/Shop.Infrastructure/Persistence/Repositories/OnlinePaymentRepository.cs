using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Payments;
using Shop.Domain.Payments;

namespace Shop.Infrastructure.Persistence.Repositories;

public class OnlinePaymentRepository(ShopDbContext context) : IOnlinePaymentRepository
{
    public async Task<bool> TryAddAsync(OnlinePayment payment, CancellationToken cancellationToken)
    {
        context.OnlinePayments.Add(payment);
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
            return true;
        }
        catch (DuplicateValueException)
        {
            context.Entry(payment).State = EntityState.Detached;
            return false;
        }
    }

    public Task<OnlinePayment?> FindByReferenceForUpdateAsync(string reference, CancellationToken cancellationToken) =>
        context.OnlinePayments
            .Include(payment => payment.Order)
            .SingleOrDefaultAsync(payment => payment.Reference == reference, cancellationToken);

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The payment or its order changed at the same moment.", exception);
        }
    }
}
