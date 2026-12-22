using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Products;

public sealed record ProductCompareQuery
{
    [EnumDataType(typeof(Language))]
    public Language Language { get; init; } = Language.Vi;

    [CompareIds]
    public int[] Id { get; init; } = [];

    [AttributeUsage(AttributeTargets.Property)]
    private sealed class CompareIdsAttribute : ValidationAttribute
    {
        public CompareIdsAttribute()
            : base("Choose one to four distinct positive product ids.")
        {
        }

        public override bool IsValid(object? value) =>
            value is int[] { Length: >= 1 and <= 4 } ids
            && ids.All(id => id > 0)
            && ids.Distinct().Count() == ids.Length;
    }
}
