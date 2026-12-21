using Shop.Domain.Brands;

namespace Shop.Application.Brands;

public interface IBrandRepository
{
    /// <summary>All brands, hidden ones included, ordered by name.</summary>
    Task<IReadOnlyList<Brand>> GetAllAsync(CancellationToken cancellationToken);

    /// <summary>The brand. Changes to it are saved by <see cref="SaveChangesAsync"/>.</summary>
    Task<Brand?> FindAsync(int id, CancellationToken cancellationToken);

    /// <param name="exceptId">The brand being edited, which may keep its own slug.</param>
    Task<bool> IsSlugTakenAsync(string slug, int? exceptId, CancellationToken cancellationToken);

    void Add(Brand brand);

    /// <exception cref="Common.DuplicateValueException">Someone else saved the same slug at the same moment.</exception>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
