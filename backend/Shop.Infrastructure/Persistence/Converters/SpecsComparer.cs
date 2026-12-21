using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace Shop.Infrastructure.Persistence.Converters;

/// <summary>Lets EF Core notice changes made inside the dictionary.</summary>
public class SpecsComparer() : ValueComparer<Dictionary<string, string[]>>(
    (left, right) => SpecsConverter.Serialize(left) == SpecsConverter.Serialize(right),
    specs => SpecsConverter.Serialize(specs).GetHashCode(StringComparison.Ordinal),
    specs => SpecsConverter.Deserialize(SpecsConverter.Serialize(specs)));
