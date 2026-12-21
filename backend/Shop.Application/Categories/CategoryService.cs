using Shop.Application.Common;
using Shop.Domain.Categories;
using Shop.Domain.Common;

namespace Shop.Application.Categories;

/// <summary>Lets administrators manage categories, hidden ones included.</summary>
public class CategoryService(ICategoryRepository categories)
{
    public async Task<IReadOnlyList<CategoryDto>> GetAllAsync(CancellationToken cancellationToken) =>
        [.. (await categories.GetAllAsync(cancellationToken)).Select(ToDto)];

    public async Task<CategoryDto?> GetAsync(int id, CancellationToken cancellationToken) =>
        await categories.FindAsync(id, cancellationToken) is { } category ? ToDto(category) : null;

    /// <exception cref="DuplicateValueException">A slug is already used in the same language.</exception>
    public async Task<CategoryDto> CreateAsync(SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        await EnsureSlugsAreFreeAsync(request, exceptId: null, cancellationToken);

        var category = new Category();
        Apply(request, category);
        categories.Add(category);
        await categories.SaveChangesAsync(cancellationToken);
        return ToDto(category);
    }

    /// <returns>Null when the category does not exist.</returns>
    /// <exception cref="DuplicateValueException">A slug is already used in the same language.</exception>
    public async Task<CategoryDto?> UpdateAsync(
        int id, SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        var category = await categories.FindAsync(id, cancellationToken);
        if (category is null)
        {
            return null;
        }

        await EnsureSlugsAreFreeAsync(request, exceptId: id, cancellationToken);
        Apply(request, category);
        await categories.SaveChangesAsync(cancellationToken);
        return ToDto(category);
    }

    private async Task EnsureSlugsAreFreeAsync(
        SaveCategoryRequest request, int? exceptId, CancellationToken cancellationToken)
    {
        List<string> takenFields = [];
        if (await categories.IsSlugTakenAsync(Language.Vi, request.Vi.Slug, exceptId, cancellationToken))
        {
            takenFields.Add("vi.slug");
        }

        if (await categories.IsSlugTakenAsync(Language.En, request.En.Slug, exceptId, cancellationToken))
        {
            takenFields.Add("en.slug");
        }

        if (takenFields.Count > 0)
        {
            throw new DuplicateValueException(takenFields);
        }
    }

    private static void Apply(SaveCategoryRequest request, Category category)
    {
        category.SortOrder = request.SortOrder;
        category.IsActive = request.IsActive;
        ApplyText(Language.Vi, request.Vi);
        ApplyText(Language.En, request.En);

        void ApplyText(Language language, CategoryText text)
        {
            var name = text.Name.Trim();
            var translation = category.Translations.SingleOrDefault(item => item.Language == language);
            if (translation is null)
            {
                category.Translations.Add(
                    new CategoryTranslation { Language = language, Name = name, Slug = text.Slug });
                return;
            }

            translation.Name = name;
            translation.Slug = text.Slug;
        }
    }

    private static CategoryDto ToDto(Category category)
    {
        return new(category.Id, category.SortOrder, category.IsActive, TextIn(Language.Vi), TextIn(Language.En));

        CategoryText TextIn(Language language)
        {
            var translation = category.Translations.Single(item => item.Language == language);
            return new(translation.Name, translation.Slug);
        }
    }
}
