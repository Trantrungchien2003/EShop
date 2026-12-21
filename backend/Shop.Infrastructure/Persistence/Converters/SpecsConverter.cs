using System.Text.Json;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Shop.Infrastructure.Persistence.Converters;

public class SpecsConverter() : ValueConverter<Dictionary<string, string[]>, string>(
    specs => Serialize(specs),
    json => Deserialize(json))
{
    internal static string Serialize(Dictionary<string, string[]>? specs) =>
        JsonSerializer.Serialize(specs ?? []);

    internal static Dictionary<string, string[]> Deserialize(string json) =>
        JsonSerializer.Deserialize<Dictionary<string, string[]>>(json) ?? [];
}
