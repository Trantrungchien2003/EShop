using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Shop.Application.Products;

public sealed record ProductDescriptionDraftRequest(
    [Required, MaxLength(50), RegularExpression("^[A-Za-z0-9]+([._-][A-Za-z0-9]+)*$")] string Sku,
    [property: JsonRequired] int BrandId,
    [property: JsonRequired] int CategoryId,
    [property: JsonRequired] bool IsQuoteOnly,
    [property: JsonRequired][Range(0, 120)] int WarrantyMonths,
    [Required] Dictionary<string, string[]> Specs,
    [Required] DraftProductName Vi,
    [Required] DraftProductName En);
