using Shop.Domain.Common;

namespace Shop.Application.ProductImports;

/// <summary>Finds a category or brand by what people type in a cell: its name or its slug.</summary>
public class NamedOptions
{
    private readonly Dictionary<int, string> _labels;

    private readonly Dictionary<string, int> _ids = [];

    public NamedOptions(IReadOnlyCollection<(int Id, string Name, string Slug)> options)
    {
        var repeatedNames = options.CountBy(option => SearchText.Normalize(option.Name))
            .Where(count => count.Value > 1)
            .Select(count => count.Key)
            .ToHashSet();
        _labels = options.ToDictionary(
            option => option.Id,
            option => repeatedNames.Contains(SearchText.Normalize(option.Name))
                ? $"{option.Name} ({option.Slug})"
                : option.Name);

        foreach (var (id, _, slug) in options)
        {
            _ids[slug] = id;
        }

        foreach (var (id, label) in _labels)
        {
            _ids[SearchText.Normalize(label)] = id;
        }
    }

    /// <summary>The names, followed by the slug when several options have the same name.</summary>
    public IReadOnlyList<string> Labels => [.. _labels.Values];

    public string LabelOf(int id) => _labels.GetValueOrDefault(id, string.Empty);

    /// <returns>Null when there is no such option, or when several have this name.</returns>
    public int? Find(string text) => _ids.TryGetValue(SearchText.Normalize(text), out var id) ? id : null;
}
