using Shop.Domain.Common;

namespace Shop.Domain.Categories;

public class CategoryTranslation
{
    public int CategoryId { get; private set; }

    public required Language Language { get; init; }

    public required string Name { get; set; }

    public required string Slug { get; set; }
}
