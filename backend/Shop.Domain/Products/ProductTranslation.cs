using Shop.Domain.Common;

namespace Shop.Domain.Products;

public class ProductTranslation
{
    private string _name = string.Empty;

    public int ProductId { get; private set; }

    public required Language Language { get; init; }

    public required string Name
    {
        get => _name;
        set
        {
            _name = value;
            SearchName = SearchText.Normalize(value);
        }
    }

    public required string Slug { get; set; }

    public string Description { get; set; } = string.Empty;

    /// <summary>Plain text, one compatible device or software item per line.</summary>
    public string Compatibility { get; set; } = string.Empty;

    /// <summary>Follows <see cref="Name"/>: lowercase, without accents.</summary>
    public string SearchName { get; private set; } = string.Empty;
}
