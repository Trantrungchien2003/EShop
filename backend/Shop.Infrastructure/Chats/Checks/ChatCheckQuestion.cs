using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Shop.Domain.Chats;
using Shop.Domain.Common;
using Shop.Infrastructure.Persistence.Seeding;

namespace Shop.Infrastructure.Chats.Checks;

public sealed record ChatCheckQuestion(
    string Id, string Topic, Language Language, CurrencyCode Currency, string Question, ChatCheckExpectations Expect)
{
    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false) },
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
    };

    public static IReadOnlyList<ChatCheckQuestion> Load()
    {
        using var stream = typeof(ChatCheckQuestion).Assembly
            .GetManifestResourceStream(typeof(ChatCheckQuestion), "ChatCheckQuestions.json")
            ?? throw new InvalidOperationException("ChatCheckQuestions.json is not embedded in the assembly.");
        return Load(stream);
    }

    public static IReadOnlyList<ChatCheckQuestion> Load(Stream stream)
    {
        using var data = typeof(SampleDataSeeder).Assembly
            .GetManifestResourceStream(typeof(SampleDataSeeder), "SampleCatalog.json")
            ?? throw new InvalidOperationException("SampleCatalog.json is not embedded in the assembly.");
        var catalog = JsonSerializer.Deserialize<SampleCatalog>(data, _jsonOptions)
            ?? throw new InvalidOperationException("SampleCatalog.json is empty.");
        var questions = JsonSerializer.Deserialize<QuestionFile>(stream, _jsonOptions)?.Questions
            ?? throw new InvalidOperationException("ChatCheckQuestions.json is empty.");
        foreach (var question in questions)
        {
            question.Validate(catalog);
        }

        return questions;
    }

    private void Validate(SampleCatalog catalog)
    {
        var validHandoff = Expect.Handoff.ValueKind switch
        {
            JsonValueKind.Undefined => true,
            JsonValueKind.String => Expect.Handoff.GetString() is "none" or "any",
            JsonValueKind.Array => Expect.Handoff.GetArrayLength() > 0 && Expect.Handoff.EnumerateArray()
                .All(item => item.ValueKind == JsonValueKind.String && Enum.GetValues<ChatHandoffReason>()
                    .Any(reason => item.ValueEquals(ChatCheckExpectations.Describe(reason)))),
            _ => false,
        };
        if (!validHandoff)
        {
            throw new JsonException($"{Id}: invalid handoff.");
        }

        foreach (var pattern in (Expect.Contains ?? []).SelectMany(group => group).Concat(Expect.Excludes ?? []))
        {
            if (pattern is ['/', .., '/'])
            {
                _ = new Regex(pattern[1..^1], RegexOptions.IgnoreCase | RegexOptions.CultureInvariant, TimeSpan.FromSeconds(1));
            }
        }

        if (Expect.CardCategory is { } key && !catalog.Categories.Any(category => category.Key == key))
        {
            throw new JsonException($"{Id}: unknown card category {key}.");
        }

        foreach (var sku in Expect.QuotesPriceOf ?? [])
        {
            if (!catalog.Products.Any(product => product.Sku == sku && !product.IsQuoteOnly))
            {
                throw new JsonException($"{Id}: expected a fixed-price SKU, got {sku}.");
            }
        }
    }

    private sealed record QuestionFile(IReadOnlyList<ChatCheckQuestion> Questions);
}
