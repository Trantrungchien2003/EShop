namespace Shop.Domain.Categories;

public class Category
{
    public int Id { get; private set; }

    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;

    public ICollection<CategoryTranslation> Translations { get; } = [];
}
