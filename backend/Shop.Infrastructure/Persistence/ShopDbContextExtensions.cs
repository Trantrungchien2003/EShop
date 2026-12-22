using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;

namespace Shop.Infrastructure.Persistence;

public static class ShopDbContextExtensions
{
    private const int DuplicateKeyInIndex = 2601;

    private const int DuplicateKeyInConstraint = 2627;

    /// <summary>
    /// Saves the changes. Services check for duplicates first, so this only fails when two people save the same
    /// value at the same moment and the database stops the second one.
    /// </summary>
    /// <exception cref="DuplicateValueException">A unique value already exists.</exception>
    public static async Task SaveUniqueChangesAsync(this ShopDbContext context, CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            throw new DuplicateValueException("A value that must be unique was just saved by someone else.", exception);
        }
    }

    /// <summary>True when the database refused the save because a unique value already exists.</summary>
    public static bool IsUniqueViolation(this DbUpdateException exception)
    {
        ArgumentNullException.ThrowIfNull(exception);
        return exception.InnerException is SqlException { Number: DuplicateKeyInIndex or DuplicateKeyInConstraint };
    }
}
