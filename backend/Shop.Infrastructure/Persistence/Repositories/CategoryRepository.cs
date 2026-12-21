using Microsoft.EntityFrameworkCore;
using Shop.Application.Categories;
using Shop.Domain.Categories;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Persistence.Repositories;

public class CategoryRepository(ShopDbContext context) : ICategoryRepository
{
    public async Task<IReadOnlyList<Category>> GetAllAsync(CancellationToken cancellationToken) =>
        await context.Categories.AsNoTracking()
            .Include(category => category.Translations)
            .OrderBy(category => category.SortOrder).ThenBy(category => category.Id)
            .ToListAsync(cancellationToken);

    public Task<Category?> FindAsync(int id, CancellationToken cancellationToken) =>
        context.Categories
            .Include(category => category.Translations)
            .SingleOrDefaultAsync(category => category.Id == id, cancellationToken);

    public Task<bool> IsSlugTakenAsync(
        Language language, string slug, int? exceptId, CancellationToken cancellationToken) =>
        context.CategoryTranslations.AnyAsync(
            translation => translation.Language == language
                && translation.Slug == slug
                && translation.CategoryId != exceptId,
            cancellationToken);

    public void Add(Category category) => context.Categories.Add(category);

    public Task SaveChangesAsync(CancellationToken cancellationToken) =>
        context.SaveUniqueChangesAsync(cancellationToken);
}
