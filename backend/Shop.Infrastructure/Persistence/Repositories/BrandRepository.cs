using Microsoft.EntityFrameworkCore;
using Shop.Application.Brands;
using Shop.Domain.Brands;

namespace Shop.Infrastructure.Persistence.Repositories;

public class BrandRepository(ShopDbContext context) : IBrandRepository
{
    public async Task<IReadOnlyList<Brand>> GetAllAsync(CancellationToken cancellationToken) =>
        await context.Brands.AsNoTracking()
            .OrderBy(brand => brand.Name).ThenBy(brand => brand.Id)
            .ToListAsync(cancellationToken);

    public Task<Brand?> FindAsync(int id, CancellationToken cancellationToken) =>
        context.Brands.SingleOrDefaultAsync(brand => brand.Id == id, cancellationToken);

    public Task<bool> IsSlugTakenAsync(string slug, int? exceptId, CancellationToken cancellationToken) =>
        context.Brands.AnyAsync(brand => brand.Slug == slug && brand.Id != exceptId, cancellationToken);

    public void Add(Brand brand) => context.Brands.Add(brand);

    public Task SaveChangesAsync(CancellationToken cancellationToken) =>
        context.SaveUniqueChangesAsync(cancellationToken);
}
