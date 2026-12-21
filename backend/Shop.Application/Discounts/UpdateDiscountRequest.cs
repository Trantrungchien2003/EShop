using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Shop.Application.Discounts;

/// <summary>Changes an upcoming sale, or only the end time of a running sale.</summary>
public sealed record UpdateDiscountRequest(
    [property: JsonRequired][Range(1, 99)] int Percent,
    [property: JsonRequired] DateTimeOffset StartAt,
    [property: JsonRequired] DateTimeOffset EndAt);
