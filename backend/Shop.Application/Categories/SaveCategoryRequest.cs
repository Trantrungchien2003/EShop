using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Shop.Application.Categories;

public sealed record SaveCategoryRequest(
    [property: JsonRequired][Range(0, 9999)] int SortOrder,
    [property: JsonRequired] bool IsActive,
    [Required] CategoryText Vi,
    [Required] CategoryText En);
