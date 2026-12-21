using Shop.Application.Common;
using Shop.Domain.Brands;

namespace Shop.Application.Brands;

/// <summary>Lets administrators manage brands, hidden ones included.</summary>
public class BrandService(IBrandRepository brands)
{
    public async Task<IReadOnlyList<BrandDto>> GetAllAsync(CancellationToken cancellationToken) =>
        [.. (await brands.GetAllAsync(cancellationToken)).Select(ToDto)];

    public async Task<BrandDto?> GetAsync(int id, CancellationToken cancellationToken) =>
        await brands.FindAsync(id, cancellationToken) is { } brand ? ToDto(brand) : null;

    /// <exception cref="DuplicateValueException">The slug is already used by another brand.</exception>
    public async Task<BrandDto> CreateAsync(SaveBrandRequest request, CancellationToken cancellationToken)
    {
        await EnsureSlugIsFreeAsync(request.Slug, exceptId: null, cancellationToken);

        var brand = new Brand
        {
            Name = request.Name.Trim(),
            Slug = request.Slug,
            IsActive = request.IsActive,
        };
        brands.Add(brand);
        await brands.SaveChangesAsync(cancellationToken);
        return ToDto(brand);
    }

    /// <returns>Null when the brand does not exist.</returns>
    /// <exception cref="DuplicateValueException">The slug is already used by another brand.</exception>
    public async Task<BrandDto?> UpdateAsync(int id, SaveBrandRequest request, CancellationToken cancellationToken)
    {
        var brand = await brands.FindAsync(id, cancellationToken);
        if (brand is null)
        {
            return null;
        }

        await EnsureSlugIsFreeAsync(request.Slug, exceptId: id, cancellationToken);
        brand.Name = request.Name.Trim();
        brand.Slug = request.Slug;
        brand.IsActive = request.IsActive;
        await brands.SaveChangesAsync(cancellationToken);
        return ToDto(brand);
    }

    private async Task EnsureSlugIsFreeAsync(string slug, int? exceptId, CancellationToken cancellationToken)
    {
        if (await brands.IsSlugTakenAsync(slug, exceptId, cancellationToken))
        {
            throw new DuplicateValueException(["slug"]);
        }
    }

    private static BrandDto ToDto(Brand brand) => new(brand.Id, brand.Name, brand.Slug, brand.IsActive);
}
