using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Shop.Application.Discounts;

/// <summary>Creates the same percentage sale for one or more products.</summary>
/// <param name="StartAt">When omitted, the sale starts immediately.</param>
public sealed record CreateDiscountsRequest(
    [Required, MinLength(1), MaxLength(100)] int[] ProductIds,
    [property: JsonRequired][Range(1, 99)] int Percent,
    DateTimeOffset? StartAt,
    [property: JsonRequired] DateTimeOffset EndAt);
