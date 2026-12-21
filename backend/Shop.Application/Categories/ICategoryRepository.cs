using Shop.Domain.Categories;
using Shop.Domain.Common;

namespace Shop.Application.Categories;

public interface ICategoryRepository
{
    /// <summary>All categories with their translations, hidden ones included, in display order.</summary>
    Task<IReadOnlyList<Category>> GetAllAsync(CancellationToken cancellationToken);

    /// <summary>The category with its translations. Changes to it are saved by <see cref="SaveChangesAsync"/>.</summary>
    Task<Category?> FindAsync(int id, CancellationToken cancellationToken);

    /// <param name="exceptId">The category being edited, which may keep its own slug.</param>
    Task<bool> IsSlugTakenAsync(Language language, string slug, int? exceptId, CancellationToken cancellationToken);

    void Add(Category category);

    /// <exception cref="Common.DuplicateValueException">Someone else saved the same slug at the same moment.</exception>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
