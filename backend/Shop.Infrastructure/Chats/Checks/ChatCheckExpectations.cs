using System.Text.Json;
using Shop.Domain.Chats;

namespace Shop.Infrastructure.Chats.Checks;

public sealed record ChatCheckExpectations(
    JsonElement Handoff = default,
    Dictionary<string, string[]>? CardSpecs = null,
    decimal? CardMaxPrice = null,
    string[][]? Contains = null,
    string[]? QuotesPriceOf = null,
    bool NoPrices = false,
    bool NotSold = false,
    string[]? Excludes = null,
    string? CardCategory = null,
    bool StaffNeedsHandoff = false)
{
    internal string ExpectedHandoff => Handoff.ValueKind switch
    {
        JsonValueKind.Undefined or JsonValueKind.Null => "unspecified",
        JsonValueKind.Array => string.Join(" or ", Handoff.EnumerateArray().Select(item => item.GetString())),
        _ => Handoff.GetString()!,
    };

    internal bool Accepts(ChatHandoffReason? reason) => Handoff.ValueKind switch
    {
        JsonValueKind.Undefined or JsonValueKind.Null => true,
        JsonValueKind.Array => reason is not null && Handoff.EnumerateArray().Any(item => item.ValueEquals(Describe(reason))),
        _ => Handoff.GetString() == (reason is null ? "none" : "any"),
    };

    internal static string Describe(ChatHandoffReason? reason) =>
        reason is null ? "none" : JsonNamingPolicy.CamelCase.ConvertName(reason.Value.ToString());
}
