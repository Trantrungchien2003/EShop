using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Categories;

/// <summary>What a customer asks for in the category menu.</summary>
public sealed record CategoryMenuQuery
{
    [EnumDataType(typeof(Language))]
    public Language Language { get; init; } = Language.Vi;

    [EnumDataType(typeof(CurrencyCode))]
    public CurrencyCode Currency { get; init; } = CurrencyCode.Vnd;

    [Range(1, 12)]
    public int Count { get; init; } = 10;
}
