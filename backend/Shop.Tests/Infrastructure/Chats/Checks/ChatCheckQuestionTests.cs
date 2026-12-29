using System.Text.Json;
using Shop.Domain.Chats;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure.Chats.Checks;
using Shop.Infrastructure.Persistence.Seeding;

namespace Shop.Tests.Infrastructure.Chats.Checks;

public class ChatCheckQuestionTests
{
    [Fact]
    public void EmbeddedQuestionsMatchTheSampleCatalogAndHandoffReasonsAsync()
    {
        var questions = ChatCheckQuestion.Load();
        Assert.Equal(42, questions.Count);
        Assert.Equal(42, questions.Select(question => question.Id).Distinct(StringComparer.OrdinalIgnoreCase).Count());

        using var stream = typeof(SampleDataSeeder).Assembly.GetManifestResourceStream(
            typeof(SampleDataSeeder), "SampleCatalog.json");
        Assert.NotNull(stream);
        using var catalog = JsonDocument.Parse(stream);
        var products = catalog.RootElement.GetProperty("products").EnumerateArray().ToArray();
        var reasons = Enum.GetNames<ChatHandoffReason>().Select(JsonNamingPolicy.CamelCase.ConvertName).ToHashSet();

        foreach (var question in questions)
        {
            var expect = question.Expect;
            Assert.All(expect.QuotesPriceOf ?? [], sku => Assert.Contains(products,
                product => product.GetProperty("sku").GetString() == sku && !product.GetProperty("isQuoteOnly").GetBoolean()));
            if (expect.CardCategory is not null || expect.CardMaxPrice is not null || expect.CardSpecs is not null)
            {
                var priceKey = question.Currency == CurrencyCode.Vnd ? "priceVnd" : "priceUsd";
                Assert.Contains(products, product =>
                    (expect.CardCategory is null || product.GetProperty("category").GetString() == expect.CardCategory)
                    && (expect.CardMaxPrice is null || product.TryGetProperty(priceKey, out var price)
                        && price.GetDecimal() <= expect.CardMaxPrice)
                    && (expect.CardSpecs ?? []).All(pair =>
                        product.GetProperty("specs").TryGetProperty(pair.Key, out var spec)
                        && pair.Value.All(value => spec.EnumerateArray().Any(element => element.ValueEquals(value)))));
            }
            Assert.All((expect.CardSpecs ?? []).Keys, key => Assert.Contains(key, (IReadOnlySet<string>)SpecKeys.All));
            if (expect.Handoff.ValueKind == JsonValueKind.Array)
            {
                Assert.NotEmpty(expect.Handoff.EnumerateArray());
                Assert.All(expect.Handoff.EnumerateArray(), item => Assert.Contains(item.GetString()!, reasons));
            }
            else if (expect.Handoff.ValueKind != JsonValueKind.Undefined)
            {
                Assert.True(expect.Handoff.GetString() is "none" or "any");
            }
        }
    }

    [Theory]
    [InlineData("""{"handoff":null}""")]
    [InlineData("""{"handoff":[]}""")]
    [InlineData("""{"handoff":["bogus"]}""")]
    [InlineData("""{"handoff":"quote"}""")]
    [InlineData("""{"quotesPriceOf":["ACH-R40"]}""")]
    [InlineData("""{"quotesPriceOf":["POS-K2102"]}""")]
    [InlineData("""{"cardCategory":"unknown"}""")]
    public void RejectsInvalidQuestions(string expect) =>
        Assert.Throws<JsonException>(() => Load(expect));

    [Theory]
    [InlineData("""{"contains":[["/(/"]]}""")]
    [InlineData("""{"excludes":["/[/"]}""")]
    public void RejectsInvalidPatterns(string expect) =>
        Assert.ThrowsAny<ArgumentException>(() => Load(expect));

    private static void Load(string expect)
    {
        var json = $$$"""
            {"questions":[{"id":"x","topic":"a","language":"vi","currency":"vnd","question":"?","expect":{{{expect}}}}]}
            """;
        using var stream = new MemoryStream(System.Text.Encoding.UTF8.GetBytes(json));
        ChatCheckQuestion.Load(stream);
    }
}
